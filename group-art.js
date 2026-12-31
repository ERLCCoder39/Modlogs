// Profiles store explicit choices only. Derived colors follow their parent until edited.
const renderGroupArtwork = (() => {
  const ARTWORK_BUCKET = 'modlogs-art';
  const root = document.documentElement;
  const panel = document.querySelector('#group-art');
  const editor = panel.querySelector('#theme-editor');
  const header = document.querySelector('#group-masthead');
  const logo = header.querySelector('img');
  const status = panel.querySelector('[role=status]');
  const retryArtwork = panel.querySelector('#retry-artwork');
  const layer = document.querySelector('.group-art-background-layer');
  const fields = {};
  let revision = 0;
  let database, failedUpload;
  const activeMode = () => root.dataset.theme === 'light' ? 'light' : 'dark';
  const opposite = mode => mode === 'dark' ? 'light' : 'dark';
  const artKey = (kind, mode) => kind + (mode === 'light' ? 'Light' : '');
  const hex = value => typeof value === 'string' && /^#[a-f\d]{6}$/i.test(value);
  const groups = [
    ['General colors', {
      accentColor:'Primary accent', secondaryAccentColor:'Secondary accent', backgroundColor:'Background',
      cardColor:'Cards', sidebarColor:'Sidebar', lineColor:'Borders and dividers', inputBackground:'Input background'
    }],
    ['Text colors', {
      primaryTextColor:'Primary text', secondaryTextColor:'Secondary text', mutedTextColor:'Muted text',
      inputTextColor:'Input text', placeholderColor:'Placeholder text', buttonTextColor:'Button text', linkColor:'Links'
    }],
    ['Buttons and interactions', {
      buttonPrimary:'Primary button', buttonSecondary:'Secondary button', buttonHover:'Button hover',
      selectedBackground:'Selected item', navHover:'Navigation hover', navActive:'Active navigation', focusRing:'Focus outline'
    }],
    ['Background and artwork', {
      tintColor:'Background tint', tintOpacity:['Tint opacity',12,100,'%'], backgroundBlur:['Blur',0,30,'px'],
      cardOpacity:['Card opacity',100,100,'%'], sidebarOpacity:['Sidebar opacity',100,100,'%']
    }],
    ['Advanced appearance', {
      borderWidth:['Border thickness',1,5,'px'], borderRadius:['Corner roundness',10,32,'px'],
      shadowStrength:['Card shadow',10,80,'%'], glowStrength:['Accent glow',32,100,'%'],
      username:'Username recognition', punishment:'Punishment recognition', violation:'Violation recognition'
    }]
  ];
  const specs = Object.assign({}, ...groups.map(([,items]) => items));
  const manualText = Object.keys(groups[1][1]);
  const ranges = Object.entries(specs).filter(([,spec]) => Array.isArray(spec));
  const themes = {
    light:{accentColor:'#065F46', lineColor:'#D8E5DD', backgroundColor:'#F3F7F4', cardColor:'#FFFFFF', primary:'#14251B', secondary:'#536B5C'},
    dark:{accentColor:'#34D399', lineColor:'#314239', backgroundColor:'#101714', cardColor:'#1B2821', primary:'#F0FDF4', secondary:'#A3B8AB'}
  };

  function initialize(details) {
    const art = details.artwork;
    const profiles = details.appearance ||= {};
    if (profiles.version === 2) return profiles;
    const legacy = {};
    // A single pre-profile palette applied to both modes. Once profiles exist,
    // the flattened fields may only reflect the last edited mode.
    if (!profiles.light && !profiles.dark) {
      for (const key of Object.keys(specs)) if (hex(details[key])) legacy[key] = details[key];
      if (legacy.accentColor === '#34D399') delete legacy.accentColor;
      if (legacy.lineColor === '#3B7058') delete legacy.lineColor;
      if (details.autoContrast === false) legacy.autoContrast = false;
      if (details.backgroundMode) legacy.backgroundMode = details.backgroundMode;
      if (Number.isFinite(details.tintOpacity)) legacy.tintOpacity = details.tintOpacity;
    }
    for (const kind of ['logo','background','banner']) if (art[kind]) art[kind+'Light'] = {...art[kind]};
    for (const mode of ['dark','light']) {
      const p = profiles[mode] ||= {...legacy};
      if (p.backgroundMode === 'solid' && (art.background || art.banner)) p.explicitSolid = true;
    }
    profiles.version = 2;
    return profiles;
  }

  function preferences() {
    return initialize(ensureGroupDetails(activeGroup));
  }
  const channels = color => [1,3,5].map(i => parseInt(color.slice(i,i+2),16));
  function mix(a,b,weight) {
    const other = channels(b);
    return '#' + channels(a).map((v,i) => Math.round(v*(1-weight)+other[i]*weight).toString(16).padStart(2,'0')).join('');
  }
  function luminance(color) {
    const [r,g,b] = channels(color).map(v => v/255).map(v => v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
    return .2126*r + .7152*g + .0722*b;
  }
  function ratio(a,b) {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
  }
  function readable(preferred, bg) {
    if (ratio(preferred,bg)>=4.5) return preferred;
    const target = luminance(bg)>.179 ? '#000000' : '#ffffff';
    for (let i=1;i<20;i++) {
      const adjusted = mix(preferred,target,i/20);
      if (ratio(adjusted,bg)>=4.5) return adjusted;
    }
    return target;
  }
  function palette(profile, mode, image) {
    const base = themes[mode], light = mode === 'light';
    const color = (key,fallback) => hex(profile[key]) ? profile[key] : fallback;
    const accent = color('accentColor',base.accentColor);
    const classic = accent.toUpperCase() === base.accentColor;
    const page = color('backgroundColor',classic ? base.backgroundColor : mix(light?'#f6f7f9':'#101115',accent,.045));
    const card = color('cardColor',classic ? base.cardColor : mix(light?'#ffffff':'#1b1c21',accent,.04));
    const alt = mix(card,accent,.07);
    const sidebar = color('sidebarColor',mix(page,accent,.12));
    const input = color('inputBackground',mix(card,page,.33));
    const button = color('buttonPrimary',accent);
    const secondary = color('secondaryAccentColor',mix(accent,'#ffffff',.28));
    const end = hex(profile.buttonPrimary) ? button : secondary;
    const values = {
      accentColor:accent, secondaryAccentColor:secondary, backgroundColor:page, cardColor:card,
      lineColor:color('lineColor',classic ? base.lineColor : mix(card,accent,.32)), sidebarColor:sidebar,
      inputBackground:input, buttonPrimary:button, buttonSecondary:color('buttonSecondary',alt),
      buttonHover:color('buttonHover',mix(button,light?'#000000':'#ffffff',.14)),
      selectedBackground:color('selectedBackground',mix(card,accent,.18)), navHover:color('navHover',mix(sidebar,accent,.1)),
      navActive:color('navActive',mix(sidebar,accent,.2)), focusRing:color('focusRing',accent),
      tintColor:color('tintColor',page), username:color('username','#60A5FA'),
      punishment:color('punishment','#FACC15'), violation:color('violation','#F87171'),
      backgroundMode:['solid','image','image-tint'].includes(profile.backgroundMode) ? profile.backgroundMode : image ? 'image':'solid',
      autoContrast:profile.autoContrast !== false
    };
    for (const [key,[,initial,max]] of ranges) {
      values[key] = Number.isFinite(profile[key]) ? Math.max(0,Math.min(max,profile[key])) : initial;
    }
    const tokens = {
      accent, 'accent-secondary':secondary, background:page, card, sidebar, 'card-secondary':alt, border:values.lineColor,
      'input-background':input, 'button-end':end, 'button-primary':button, 'button-secondary':values.buttonSecondary,
      'button-hover':values.buttonHover, 'selected-background':values.selectedBackground, 'nav-hover':values.navHover,
      'nav-active':values.navActive, 'focus-ring':values.focusRing, tint:values.tintColor,
      'tint-opacity':values.backgroundMode==='image-tint' ? values.tintOpacity/100 : 0,
    };
    for (const [key,[,,,unit]] of ranges) {
      if (key==='tintOpacity') continue;
      tokens[key.replace(/[A-Z]/g, c => '-'+c.toLowerCase())] = values[key]+unit;
    }
    if (!Number.isFinite(profile.borderRadius)) delete tokens['border-radius'];
    return {values,tokens};
  }

  function paint(profile) {
    const mode = activeMode();
    const bg = fields.background;
    const {values:v,tokens:t} = palette(profile,mode,bg.paths?.length);
    const base = themes[mode];
    const hasImage = bg.url && v.backgroundMode !== 'solid';
    const backdrop = hasImage ? mix(bg.sample || t.background,v.tintColor,t['tint-opacity']) : t.background;
    const surfaces = {
      page:backdrop, base:t.background, card:mix(backdrop,t.card,v.cardOpacity/100), opaque:t.card,
      side:mix(backdrop,t.sidebar,v.sidebarOpacity/100), alt:t['card-secondary'], input:v.inputBackground,
      nav:v.navActive, navhover:v.navHover, selected:v.selectedBackground,
      button:v.buttonPrimary, secondary:v.buttonSecondary, hover:v.buttonHover, brand:t.accent
    };
    const set = (key,value) => root.style.setProperty('--'+key,value);
    root.style.removeProperty('--theme-border-radius');
    for (const [key,value] of Object.entries(t)) set('theme-'+key,value);
    const warnings = new Set();
    function foreground(key, preferred, surface) {
      const custom = hex(profile[key]) && !v.autoContrast;
      const value = custom ? profile[key] : readable(preferred,surface);
      if (custom && ratio(value,surface)<4.5) warnings.add(specs[key]);
      return value;
    }
    for (const [key,surface] of Object.entries(surfaces)) {
      if (key==='brand') {
        set('brand-primary',readable('#ffffff',surface));
        continue;
      }
      const action = ['button','secondary','hover'].includes(key);
      const primary = action ? 'buttonTextColor' : key==='input' ? 'inputTextColor' : 'primaryTextColor';
      const fg = foreground(primary, action ? (luminance(surface)>.179 ? '#07140f' : '#ffffff') : base.primary,surface);
      set(key+'-primary',fg);
      if (key==='button' && ratio(fg,t['button-end'])<4.5) {
        if (v.autoContrast || !hex(profile.buttonTextColor)) set('theme-button-end',readable(t['button-end'],fg));
        else warnings.add(specs.buttonTextColor);
      }
      if (action) continue;
      set(key+'-secondary',foreground('secondaryTextColor',base.secondary,surface));
      set(key+'-muted',foreground('mutedTextColor',mix(surface,base.secondary,.83),surface));
      set(key+'-link',foreground('linkColor',t.accent,surface));
      set(key+'-accent',readable(t.accent,surface));
      set(key+'-error',readable('#de384d',surface));
      set(key+'-success',readable('#159463',surface));
      set(key+'-warning',readable('#d68a10',surface));
    }
    for (const key of ['username','punishment','violation']) {
      // Preserve the user's exact syntax picks. Adapt the stock palette on light surfaces.
      const syntax = surface => hex(profile[key]) ? profile[key] : readable(v[key],surface);
      set('theme-'+key,syntax(surfaces.input));
      set('legend-'+key,syntax(surfaces.card));
    }
    set('input-placeholder',foreground('placeholderColor',base.secondary,surfaces.input));
    const defaults = {primaryTextColor:'card-primary', secondaryTextColor:'card-secondary', mutedTextColor:'card-muted',
      inputTextColor:'input-primary',placeholderColor:'input-placeholder',buttonTextColor:'button-primary',linkColor:'card-link'};
    for (const [key,token] of Object.entries(defaults)) v[key] = hex(profile[key]) ? profile[key] : root.style.getPropertyValue('--'+token);
    const warning = panel.querySelector('.contrast-warning');
    warning.hidden = !warnings.size;
    warning.querySelector('span').textContent = 'Low contrast on some surfaces · '+[...warnings].join(', ');
    document.querySelector('meta[name=theme-color]').content = t.background;
    syncControls(v);
    set('preview-overlay',hasImage ? 'color-mix(in srgb,'+v.tintColor+' '+(t['tint-opacity']*100)+'%,transparent)' : 'transparent');
    showArtwork(hasImage);
  }

  const controls = new Map();
  const modeSelect = document.createElement('select');
  modeSelect.id = 'group-background-mode';
  for (const [value,label] of [['solid','Solid color'],['image','Image'],['image-tint','Image + tint']]) modeSelect.add(new Option(label,value));
  const auto = document.createElement('input');
  auto.type = 'checkbox';
  auto.id = 'group-auto-contrast';
  modeSelect.onchange = () => update(p => {
    p.backgroundMode = modeSelect.value;
    p.explicitSolid = p.backgroundMode === 'solid';
  });
  auto.onchange = () => update(p => p.autoContrast = auto.checked);
  panel.querySelector('#fix-contrast').onclick = () => update(p => p.autoContrast = true);

  function update(edit) {
    if (!enabled()) return;
    const details = ensureGroupDetails(activeGroup);
    const p = initialize(details)[activeMode()];
    edit(p);
    saveState();
    paint(p);
  }
  function action(label, fn) {
    const button = document.createElement('button');
    button.className = 'text-button';
    button.type = 'button';
    button.textContent = label;
    button.onclick = fn;
    return button;
  }
  function makeControl(key,spec) {
    const row = document.createElement('div');
    const range = Array.isArray(spec);
    const label = range ? spec[0] : spec;
    const id = 'group-'+key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());
    row.innerHTML = '<label></label><div class="theme-inputs"><input></div>';
    const title = row.querySelector('label');
    title.textContent = label;
    title.htmlFor = id;
    const container = row.lastElementChild;
    const input = container.firstElementChild;
    input.id = id;
    input.type = range ? 'range' : 'color';
    const extra = document.createElement(range ? 'output' : 'input');
    if (range) {
      input.min = 0;
      input.max = spec[2];
      title.append(extra);
    } else {
      extra.type = 'text';
      extra.maxLength = 7;
      extra.autocomplete = 'off';
      extra.spellcheck = false;
      extra.setAttribute('aria-label',label+' hexadecimal value');
      extra.oninput = () => {
        const value = '#'+extra.value.trim().replace(/^#/,'');
        extra.setAttribute('aria-invalid',String(!hex(value)));
        if (hex(value)) changeValue(value);
      };
      extra.onblur = () => {
        extra.value = input.value.toUpperCase();
        extra.removeAttribute('aria-invalid');
      };
      container.append(extra);
    }
    function changeValue(value) {
      update(p => {
        p[key] = value;
        if (manualText.includes(key)) p.autoContrast = false;
      });
    }
    input.oninput = () => changeValue(range ? Number(input.value) : input.value);
    const reset = action('Reset',()=>update(p => delete p[key]));
    reset.setAttribute('aria-label','Reset '+label);
    container.append(reset);
    controls.set(key,{input,extra,range});
    return row;
  }

  function confirmEdit(title,description,fn) {
    const group = activeGroup, mode = activeMode(), session = workspaceSession;
    showConfirmModal(title,description,'Confirm','GROUP APPEARANCE',()=>{
      if (session !== workspaceSession || group !== activeGroup || mode !== activeMode() || !enabled()) return;
      fn();
      saveState();
      render();
    });
  }
  function copyToOther(keys) {
    const source = activeMode(), target = opposite(source);
    const profiles = preferences();
    if (!keys) profiles[target] = structuredClone(profiles[source]);
    else for (const key of keys) {
      if (Object.hasOwn(profiles[source],key)) profiles[target][key] = profiles[source][key];
      else delete profiles[target][key];
    }
    if (!keys || keys.includes('backgroundMode')) {
      const before = referencedPaths(appState.groupDetails);
      const art = ensureGroupDetails(activeGroup).artwork;
      for (const kind of ['logo','background','banner']) {
        const value = art[artKey(kind,source)];
        if (value) art[artKey(kind,target)] = {...value};
        else delete art[artKey(kind,target)];
      }
      const after = referencedPaths(appState.groupDetails);
      for (const path of before) if (!after.has(path)) rememberCleanup(path,workspaceSession.revision+1);
    }
  }

  for (const [index,[title,items]] of groups.entries()) {
    const section = document.createElement('details');
    section.open = index===0;
    section.innerHTML = '<summary></summary><div class="theme-fields"></div><div class="theme-actions"></div>';
    section.firstElementChild.textContent = title;
    const grid = section.querySelector('.theme-fields');
    const keys = Object.keys(items);
    if (index===1) {
      const label = document.createElement('label');
      label.append(auto,'Automatic contrast');
      const hint = document.createElement('small');
      hint.textContent = 'Editing a text color switches to manual contrast. Automatic contrast keeps your swatches saved.';
      label.append(hint);
      grid.before(label);
      keys.push('autoContrast');
    }
    if (index===3) {
      const help = document.createElement('small');
      help.textContent = 'Upload PNG, JPEG or WebP images up to 5 MB. Solid color hides your artwork without removing it.';
      const label = document.createElement('label');
      label.textContent = 'Background mode';
      label.append(modeSelect);
      grid.before(help,panel.querySelector('.art-fields'));
      grid.append(label);
      keys.push('backgroundMode','explicitSolid');
    }
    for (const [key,spec] of Object.entries(items)) grid.append(makeControl(key,spec));
    section.lastElementChild.append(
      action('Reset category',()=>update(p=>{for (const key of keys) delete p[key];})),
      action('Apply to both modes',()=>confirmEdit('Apply '+title.toLowerCase()+' to both modes?',
        'Replace this category in '+opposite(activeMode())+' mode.'+(index===3 ? ' This includes the logo and background.' : ''),()=>copyToOther(keys)))
    );
    editor.querySelector('#theme-categories').append(section);
  }
  const copy = panel.querySelector('#copy-appearance');
  copy.onclick = () => confirmEdit('Copy this appearance?', 'Replace the other mode’s colors, effects and artwork with this mode’s settings.',()=>copyToOther());
  for (const mode of ['light','dark']) {
    panel.querySelector('#reset-'+mode+'-appearance').onclick = ()=>confirmEdit('Reset '+mode+' mode?',
      'Restore default colors and effects. Uploaded artwork will stay available.',()=>preferences()[mode]={});
  }
  panel.querySelector('#reset-theme').onclick = ()=>confirmEdit('Reset entire theme?',
    'Restore both modes for this group. Uploaded artwork will stay available.',()=>{
      const profiles = preferences();
      profiles.light = {};
      profiles.dark = {};
    });
  function syncControls(values) {
    const mode = activeMode();
    panel.querySelector('#editing-mode').textContent = 'Editing '+mode+' mode';
    copy.textContent = 'Copy '+mode+' to '+opposite(mode);
    modeSelect.value = values.backgroundMode;
    auto.checked = values.autoContrast;
    for (const [key,{input,extra,range}] of controls) {
      input.value = values[key];
      if (range) extra.value = values[key]+specs[key][3];
      else if (document.activeElement !== extra) {
        extra.value = values[key].toUpperCase();
        extra.removeAttribute('aria-invalid');
      }
    }
  }

  function localImage(path, value) {
    database ||= new Promise((resolve, reject) => {
      const request = indexedDB.open('modlogs-art', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('images');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return database.then(db => new Promise((resolve, reject) => {
      const tx = db.transaction('images', value === undefined ? 'readonly' : 'readwrite');
      const store = tx.objectStore('images');
      const request = value === undefined ? store.get(path) : value ? store.put(value, path) : store.delete(path);
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    }));
  }

  async function resize(file, limit) {
    if (file.size > 5242880) throw {code:'OverLimit'};
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const signature = String.fromCharCode(...bytes);
    const png = signature.startsWith('\x89PNG\r\n\x1a\n');
    const jpeg = signature.startsWith('\xff\xd8\xff');
    const webp = signature.startsWith('RIFF') && signature.slice(8) === 'WEBP';
    if (!png && !jpeg && !webp) throw {code:'InvalidFile'};
    const image = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, limit / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error();
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .85));
    if (!blob) throw new Error();
    // Some browsers fall back to PNG when the WebP encoder is unavailable.
    if (blob.size > 5242880 || !['image/webp','image/png','image/jpeg'].includes(blob.type)) {
      return new Blob([file], { type: png ? 'image/png' : jpeg ? 'image/jpeg' : 'image/webp' });
    }
    return blob;
  }

  const bucket = () => supabaseClient.storage.from(ARTWORK_BUCKET);
  const pathFor = (id, extension = '') => remoteWorkspaceUserId + '/' + id + extension;
  const pathForEntry = entry => pathFor(entry.id, /^(webp|png|jpe?g)$/.test(entry.extension) ? `.${entry.extension}` : '');
  const enabled = () => isAuthenticated && remoteWorkspaceUserId && activeGroup !== 'No Group';

  async function verifyArtworkOwner(state) {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    if (!state?.ready || state !== workspaceSession || data.session?.user?.id !== state.id ||
        state.id !== remoteWorkspaceUserId) throw {code:'SessionMismatch'};
    return state.id;
  }

  // Journal only paths the server accepted. After an ambiguous write, wait
  // for a later confirmed revision before deciding whether a file is unused.
  const cleanupPrefix = 'modlogs-art-cleanup:';
  function rememberCleanup(path, revision) {
    try {
      if (revision === null) localStorage.removeItem(cleanupPrefix + path);
      else localStorage.setItem(cleanupPrefix + path, String(revision));
    } catch (error) { syncError('cleanup', 'local-storage', error); }
  }

  function referencedPaths(details) {
    return new Set(Object.values(details || {}).flatMap(group =>
      Object.values(group.artwork || {}).filter(item => item?.id).map(pathForEntry)));
  }

  async function discard(paths) {
    if (!paths.length) return;
    try {
      const { error } = await bucket().remove(paths);
      if (error) throw error;
      for (const path of paths) {
        rememberCleanup(path, null);
        await localImage(path, null).catch(error => syncError('cleanup','indexeddb',error));
      }
    } catch (error) {
      showToast(syncError('cleanup', 'storage-delete', error).message);
    }
  }

  function retryCleanup(state, data) {
    if (state !== workspaceSession || state.id !== remoteWorkspaceUserId) return;
    try {
      const keys = Object.keys(localStorage).filter(key => key.startsWith(cleanupPrefix + state.id + '/'));
      if (!keys.length) return;
      const used = referencedPaths(data.groupDetails);
      const unused = [];
      for (const key of keys) {
        const path = key.slice(cleanupPrefix.length);
        if (!/^[a-f0-9-]{36}\/[a-f0-9-]{36}(?:\.(?:webp|png|jpe?g))?$/.test(path)) continue;
        if (Number(localStorage.getItem(key)) > state.revision) continue;
        if (used.has(path)) rememberCleanup(path, null);
        else unused.push(path);
      }
      void discard(unused);
    } catch (error) { syncError('cleanup', 'local-storage', error); }
  }

  async function change(kind, file, limit) {
    if (!enabled()) return;
    const state = workspaceSession;
    const group = activeGroup;
    const mode = activeMode();
    const key = artKey(kind,mode);
    const current = revision;
    const valid = () => state === workspaceSession && current === revision && activeGroup === group && activeMode() === mode;
    const previous = fields[kind].paths;
    const controls = panel.querySelectorAll('.art-fields button, #retry-artwork');
    controls.forEach(button => button.disabled = true);
    status.dataset.busy = 'true';
    status.textContent = 'Saving…';
    let entry, blob, uploadedPath, prepared;
    let stage = 'conversion';
    try {
      if (file) {
        blob = await resize(file, limit);
        prepared = { blob, sample:await inspectImage(blob) };
      }
      stage = 'authentication';
      const owner = await verifyArtworkOwner(state);
      if (!valid()) return;
      if (blob) {
        stage = 'storage-upload';
        const id = crypto.randomUUID();
        const extension = { 'image/webp':'webp', 'image/png':'png', 'image/jpeg':'jpg' }[blob.type];
        const path = owner + '/' + id + '.' + extension;
        const result = await bucket().upload(path, blob, { contentType:blob.type, upsert:false });
        if (result.error) throw result.error;
        uploadedPath = path;
        entry = { id, extension, synced:true };
      }
      stage = 'workspace-sync';
      // Apply only the changed field to the live state after the conditional write.
      // Resolve by stable details identity (artwork survives normalization and renames).
      const original = appState.groupDetails[group]?.artwork;
      const apply = target => {
        const details = target === appState
          ? Object.values(target.groupDetails).find(item => item.artwork === original)
          : target.groupDetails[group];
        if (!details) return;
        const artwork = details.artwork;
        if (kind === 'background') {
          delete artwork[artKey('banner',mode)];
          const profile = details.appearance[mode];
          profile.backgroundImage = entry?.id || '';
          if (entry && !profile.explicitSolid && profile.backgroundMode !== 'image-tint') profile.backgroundMode = 'image';
        }
        if (entry) artwork[key] = entry;
        else delete artwork[key];
      };
      await enqueueSave(state, () => {
        if (uploadedPath) rememberCleanup(uploadedPath, state.revision + 1);
        return writeWorkspace(state, {valid, apply});
      });
      if (state !== workspaceSession) return;
      const committed = uploadedPath;
      uploadedPath = '';
      if (committed) rememberCleanup(committed, null);
      if (committed) void localImage(committed, blob).catch(error => syncError('cache','indexeddb',error));
      if (state !== workspaceSession) return;
      if (activeGroup === group || ensureGroupDetails(activeGroup).artwork === original) {
        render(committed ? { ...prepared, path:committed } : null);
      }
      const used = referencedPaths(appState.groupDetails);
      const unused = previous.filter(path => !used.has(path));
      for (const path of unused) rememberCleanup(path, state.revision);
      await discard(unused);
    } catch (error) {
      if (error.code === 'OverLimit' || error.code === 'InvalidFile') stage = 'validation';
      const failure = error.reported ? error : syncError(file ? 'upload' : 'remove', stage, error);
      // A timeout can mean the DB committed but the reply was lost. Never delete
      // that object based on an ambiguous result. Rejected POSTs have no path.
      const rejected = ['Cancelled','Conflict'].includes(failure.code) ||
        (failure.status >= 400 && failure.status < 500 && failure.status !== 408);
      if (uploadedPath && rejected && state === workspaceSession) await discard([uploadedPath]);
      if (valid()) {
        status.textContent = failure.message;
        failedUpload = {kind, file, limit};
        retryArtwork.hidden = false;
      }
    } finally {
      status.dataset.busy = 'false';
      controls.forEach(button => button.disabled = false);
    }
  }

  for (const [kind, label, limit] of [['logo','Logo',384], ['background','Banner & background',1920]]) {
    const row = document.createElement('div');
    row.innerHTML = '<strong></strong><div class="art-preview"></div><input type="file" accept="image/png,image/jpeg,image/webp" hidden><button class="small-action" type="button">Upload</button> <button class="text-button" type="button" hidden>Remove</button><small></small>';
    row.querySelector('strong').textContent = label;
    const input = row.querySelector('input');
    const [upload, remove] = row.querySelectorAll('button');
    remove.setAttribute('aria-label', 'Remove group ' + label.toLowerCase());
    upload.onclick = () => input.click();
    input.onchange = () => {
      if (input.files.length) void change(kind, input.files[0], limit);
      input.value = '';
    };
    remove.onclick = () => change(kind, null, limit);
    fields[kind] = { label, preview:row.querySelector('.art-preview'), note:row.querySelector('small'), upload, remove };
    panel.querySelector('.art-fields').append(row);
  }

  retryArtwork.onclick = () => {
    if (failedUpload) void change(failedUpload.kind, failedUpload.file, failedUpload.limit);
  };
  let visibleImage = '';
  function showArtwork(show) {
    const css = show ? fields.background.css : '';
    header.hidden = !css;
    logo.hidden = !fields.logo.url;
    if (fields.logo.url) header.hidden = false;
    panel.querySelector('.theme-preview').style.setProperty('--preview-art',css || 'none');
    if (css === visibleImage) return;
    // Switching to a different group or solid mode clears stale artwork at once.
    visibleImage = css;
    layer.classList.remove('is-visible');
    layer.style.setProperty('--artwork',css || 'none');
    header.style.backgroundImage = css || 'none';
    if (css) {
      // Resolve the starting opacity once per image, never during slider edits.
      layer.getBoundingClientRect();
      requestAnimationFrame(() => {
        if (visibleImage === css) layer.classList.add('is-visible');
      });
    }
  }

  function render(prepared) {
    const current = ++revision;
    const active = Boolean(enabled());
    const mode = activeMode();
    panel.hidden = !isAuthenticated;
    editor.hidden = !active;
    panel.querySelector('h2').textContent = active ? activeGroup : 'Select a group to customize its appearance';
    status.textContent = '';
    failedUpload = null;
    retryArtwork.hidden = true;
    header.querySelector('strong').textContent = active ? activeGroup : '';
    const profile = active ? preferences()[mode] : {};
    const art = active ? appState.groupDetails[activeGroup].artwork : {};
    for (const [kind,field] of Object.entries(fields)) {
      const candidates = [art[artKey(kind,mode)]];
      if (kind==='background') candidates.push(art[artKey('banner',mode)]);
      const entries = candidates.filter(entry => /^[a-f0-9-]{36}$/.test(entry?.id));
      const paths = [...new Set(entries.map(pathForEntry))];
      const reuse = field.url && field.group===activeGroup && field.paths.join()===paths.join();
      field.group = activeGroup;
      field.paths = paths;
      field.upload.disabled = field.remove.disabled = false;
      field.remove.hidden = !entries.length;
      field.upload.textContent = entries.length ? 'Replace' : 'Upload';
      field.upload.setAttribute('aria-label',field.upload.textContent+' group '+field.label.toLowerCase());
      if (reuse) continue;
      if (kind==='background') showArtwork(false);
      else logo.removeAttribute('src');
      field.preview.style.backgroundImage = '';
      if (field.url) URL.revokeObjectURL(field.url);
      field.url = field.css = field.sample = field.note.textContent = '';
      if (prepared && paths[0]===prepared.path) {
        present(kind,field,prepared.blob,prepared.sample,true);
      } else if (entries.length) void display(kind,field,entries,current);
    }
    paint(profile);
  }

  async function inspectImage(blob) {
    const image = await createImageBitmap(blob);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d');
      context.drawImage(image,0,0,1,1);
      const pixel = context.getImageData(0,0,1,1).data;
      return '#'+Array.from(pixel.slice(0,3),v=>v.toString(16).padStart(2,'0')).join('');
    } finally { image.close(); }
  }
  async function display(kind, field, [entry, ...fallback], current) {
    const path = pathForEntry(entry);
    let blob = await localImage(path).catch(error => { syncError('read', 'indexeddb', error); return null; });
    let downloaded = false;
    if (current !== revision) return;
    // Always try cloud storage when the local cache is empty. Older artwork
    // records may not have a reliable synced flag, but the account path is
    // enough to safely request the user's private object.
    if (!blob && remoteWorkspaceUserId) {
      try {
        const result = await bucket().download(path);
        if (result.error) throw result.error;
        blob = result.data;
      } catch (error) {
        const failure = syncError('read', 'storage-download', error);
        if (current === revision && !fallback.length) field.note.textContent = failure.message;
      }
      if (current !== revision) return;
      if (blob) {
        downloaded = true;
        void localImage(path, blob).catch(() => {});
      }
    }
    if (!blob) {
      if (fallback.length) return display(kind, field, fallback, current);
      field.note.textContent ||= 'Image unavailable on this device.';
      return;
    }
    let sample;
    try { sample = await inspectImage(blob); }
    catch {
      if (current!==revision) return;
      if (fallback.length) return display(kind,field,fallback,current);
      field.note.textContent = 'The browser could not decode this image.';
      return;
    }
    if (current!==revision) return;
    present(kind,field,blob,sample,entry.synced || downloaded);
    paint(preferences()[activeMode()]);
  }
  function present(kind,field,blob,sample,synced) {
    field.note.textContent = synced ? 'Image uploaded' : 'Saved in this browser only';
    field.sample = sample;
    field.url = URL.createObjectURL(blob);
    field.css = 'url("'+field.url+'")';
    field.preview.style.backgroundImage = field.css;
    if (kind==='logo') logo.src = field.url;
  }
  render.retryCleanup = retryCleanup;
  render.applyTheme = render;
  return render;
})();
