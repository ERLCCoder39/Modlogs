const renderGroupArtwork = (() => {
  const ARTWORK_BUCKET = 'modlogs-art';
  const panel = document.querySelector('#group-art');
  const header = document.querySelector('#group-masthead');
  const logo = header.querySelector('img');
  const status = panel.querySelector('[role=status]');
  const main = document.querySelector('.main-content');
  const accentColor = panel.querySelector('#group-accent-color');
  const lineColor = panel.querySelector('#group-line-color');
  const backgroundColor = panel.querySelector('#group-background-color');
  const cardColor = panel.querySelector('#group-card-color');
  const backgroundMode = panel.querySelector('#group-background-mode');
  const tintOpacity = panel.querySelector('#group-tint-opacity');
  const tintOpacityValue = panel.querySelector('#group-tint-opacity-value');
  const resetLightAppearance = panel.querySelector('#reset-light-appearance');
  const resetDarkAppearance = panel.querySelector('#reset-dark-appearance');
  const retryArtwork = panel.querySelector('#retry-artwork');
  const primaryTextColor = panel.querySelector('#group-primary-text-color');
  const secondaryTextColor = panel.querySelector('#group-secondary-text-color');
  const inputTextColor = panel.querySelector('#group-input-text-color');
  const buttonTextColor = panel.querySelector('#group-button-text-color');
  const autoContrast = panel.querySelector('#group-auto-contrast');
  const backgroundLayers = [];
  const fields = {};
  let revision = 0;
  let database;
  let appearanceSaveTimer;
  let failedUpload;

  function activeMode() { return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'; }

  function appearanceFor(details) {
    const mode = activeMode();
    details.appearance ||= {};
    const artwork = details.artwork || {};
    const legacyImage = artwork.background || artwork.banner;
    const legacy = {
      accentColor: details.accentColor,
      lineColor: details.lineColor,
      backgroundColor: details.backgroundColor,
      cardColor: details.cardColor,
      backgroundMode: details.backgroundMode || (legacyImage ? 'image' : 'solid'),
      backgroundImage: legacyImage?.id || '',
      tintOpacity: Number.isFinite(Number(details.tintOpacity)) ? Number(details.tintOpacity) : 12,
      primaryTextColor: details.primaryTextColor || '',
      secondaryTextColor: details.secondaryTextColor || '',
      inputTextColor: details.inputTextColor || '',
      buttonTextColor: details.buttonTextColor || '',
      autoContrast: details.autoContrast !== false
    };
    details.appearance[mode] ||= { ...legacy };
    const profile = details.appearance[mode];
    profile.accentColor ||= legacy.accentColor || '#34D399';
    profile.lineColor ||= legacy.lineColor || '#3B7058';
    profile.backgroundColor ||= legacy.backgroundColor || '';
    profile.cardColor ||= legacy.cardColor || '';
    profile.backgroundMode = ['solid', 'image', 'image-tint'].includes(profile.backgroundMode) ? profile.backgroundMode : legacy.backgroundMode;
    profile.backgroundImage ||= legacyImage?.id || '';
    profile.tintOpacity = Math.min(100, Math.max(0, Number(profile.tintOpacity ?? 12)));
    profile.autoContrast = profile.autoContrast !== false;
    return profile;
  }

  function layerStyle(profile, css) {
    if (!css || profile.backgroundMode === 'solid') return 'none';
    if (profile.backgroundMode === 'image') return css;
    return `linear-gradient(color-mix(in srgb,var(--theme-group-page) ${profile.tintOpacity}%,transparent) 0 100%),${css}`;
  }

  function currentLayer() { return backgroundLayers.filter(layer => layer.isConnected).at(-1); }

  function fadeBackground(css, profile) {
    const previous = currentLayer();
    const layer = document.createElement('div');
    layer.className = 'group-art-background-layer';
    layer.dataset.backgroundCss = css;
    layer.style.backgroundImage = layerStyle(profile, css);
    layer.style.backgroundColor = 'var(--theme-group-page)';
    // Keep the newest layer at the top of the scroll container so sticky
    // positioning anchors it to the visible workspace rather than page length.
    main.prepend(layer);
    backgroundLayers.push(layer);
    main.classList.add('has-art');
    requestAnimationFrame(() => layer.classList.add('is-visible'));
    if (previous) {
      previous.classList.remove('is-visible');
      window.setTimeout(() => previous.remove(), 750);
    }
  }

  function fadeBackgroundOut() {
    const current = currentLayer();
    if (!current) return;
    current.classList.remove('is-visible');
    window.setTimeout(() => {
      current.remove();
      if (!backgroundLayers.some(layer => layer.isConnected)) main.classList.remove('has-art');
    }, 750);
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

  function contrastFor(hex) {
    const value = String(hex || '').replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(value)) return '#07140F';
    const channels = [0, 2, 4].map(index => parseInt(value.slice(index, index + 2), 16) / 255).map(channel => channel <= .03928 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
    const luminance = .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
    return luminance > .48 ? '#07140F' : '#F8FFFB';
  }

  function colorChannels(hex) {
    const value = String(hex || '').replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(value)) return null;
    return [0, 2, 4].map(index => parseInt(value.slice(index, index + 2), 16) / 255).map(channel => channel <= .03928 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
  }

  function contrastRatio(foreground, background) {
    const fg = colorChannels(foreground);
    const bg = colorChannels(background);
    if (!fg || !bg) return 21;
    const luminance = channels => .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
    const [a, b] = [luminance(fg), luminance(bg)].sort((left, right) => right - left);
    return (a + .05) / (b + .05);
  }

  function textTokens(profile, page, card) {
    const primary = profile.autoContrast || !/^#[0-9a-f]{6}$/i.test(profile.primaryTextColor) ? contrastFor(card) : profile.primaryTextColor;
    const secondary = profile.autoContrast || !/^#[0-9a-f]{6}$/i.test(profile.secondaryTextColor) ? contrastFor(page) : profile.secondaryTextColor;
    const input = profile.autoContrast || !/^#[0-9a-f]{6}$/i.test(profile.inputTextColor) ? contrastFor(card) : profile.inputTextColor;
    const button = profile.autoContrast || !/^#[0-9a-f]{6}$/i.test(profile.buttonTextColor) ? contrastFor(profile.accentColor) : profile.buttonTextColor;
    return { primary, secondary, input, button };
  }

  function applyThemeTokens(accent, line) {
    const root = document.documentElement;
    root.style.setProperty('--theme-accent-text', accent);
    root.style.setProperty('--theme-accent-light', `color-mix(in srgb, ${accent} 68%, white)`);
    root.style.setProperty('--theme-accent-dark', `color-mix(in srgb, ${accent} 78%, black)`);
    root.style.setProperty('--theme-accent-bg', `color-mix(in srgb, ${accent} 18%, transparent)`);
    root.style.setProperty('--theme-accent-soft', `color-mix(in srgb, ${accent} 10%, transparent)`);
    root.style.setProperty('--theme-accent-shadow', `color-mix(in srgb, ${accent} 42%, transparent)`);
    root.style.setProperty('--theme-accent-contrast', contrastFor(accent));
    root.style.setProperty('--theme-border', line);
    root.style.setProperty('--theme-border-soft', `color-mix(in srgb, ${line} 58%, transparent)`);
    root.style.setProperty('--line', line);
    root.style.setProperty('--theme-sidebar', `color-mix(in srgb, ${accent} 12%, transparent)`);
  }

  function themeDefaults() {
    return document.documentElement.dataset.theme === 'light'
      ? { page: '#F3F7F4', card: '#FFFFFF' }
      : { page: '#101714', card: '#1B2821' };
  }

  function applyAppearance(profile) {
    const root = document.documentElement;
    const defaults = themeDefaults();
    const page = profile.backgroundColor || defaults.page;
    const card = profile.cardColor || defaults.card;
    const text = textTokens(profile, page, card);
    applyThemeTokens(profile.accentColor, profile.lineColor);
    root.style.setProperty('--theme-group-page', page);
    root.style.setProperty('--theme-group-card', card);
    root.style.setProperty('--theme-text-primary', text.primary);
    root.style.setProperty('--theme-text-secondary', text.secondary);
    root.style.setProperty('--theme-text-input', text.input);
    root.style.setProperty('--theme-text-button', text.button);
    if (accentColor) accentColor.value = profile.accentColor;
    if (lineColor) lineColor.value = profile.lineColor;
    if (backgroundColor) backgroundColor.value = page;
    if (cardColor) cardColor.value = card;
    if (backgroundMode) backgroundMode.value = profile.backgroundMode;
    if (tintOpacity) tintOpacity.value = String(profile.tintOpacity);
    if (tintOpacityValue) tintOpacityValue.value = `${profile.tintOpacity}%`;
    if (autoContrast) autoContrast.checked = profile.autoContrast;
    if (primaryTextColor) primaryTextColor.value = text.primary;
    if (secondaryTextColor) secondaryTextColor.value = text.secondary;
    if (inputTextColor) inputTextColor.value = text.input;
    if (buttonTextColor) buttonTextColor.value = text.button;
    const layer = currentLayer();
    if (layer) {
      layer.style.backgroundColor = page;
      layer.style.backgroundImage = layerStyle(profile, layer.dataset.backgroundCss);
    }
    if (profile.backgroundMode === 'solid') {
      fadeBackgroundOut();
    } else if (!layer && fields.background?.url && profile.backgroundImage) {
      fadeBackground(`url("${fields.background.url}")`, profile);
    }
  }

  async function change(kind, file, limit) {
    if (!enabled()) return;
    const state = workspaceSession;
    const group = activeGroup;
    const current = revision;
    const valid = () => state === workspaceSession && current === revision && activeGroup === group;
    const previous = fields[kind].paths;
    const controls = panel.querySelectorAll('button');
    controls.forEach(button => button.disabled = true);
    status.textContent = 'Saving…';
    let entry, blob, uploadedPath;
    let stage = 'conversion';
    try {
      if (file) blob = await resize(file, limit);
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
          delete artwork.banner;
          for (const profile of Object.values(details.appearance || {})) {
            if (profile) profile.backgroundImage = entry?.id || '';
          }
        }
        if (entry) artwork[kind] = entry;
        else delete artwork[kind];
      };
      await enqueueSave(state, () => {
        if (uploadedPath) rememberCleanup(uploadedPath, state.revision + 1);
        return writeWorkspace(state, {valid, apply});
      });
      if (state !== workspaceSession) return;
      const committed = uploadedPath;
      uploadedPath = '';
      if (committed) rememberCleanup(committed, null);
      if (committed) await localImage(committed, blob).catch(error => syncError('cache','indexeddb',error));
      if (state !== workspaceSession) return;
      if (activeGroup === group || ensureGroupDetails(activeGroup).artwork === original) render();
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

  function render() {
    clearTimeout(appearanceSaveTimer);
    const current = ++revision;
    const active = Boolean(enabled());
    panel.hidden = !isAuthenticated;
    panel.querySelector('h2').textContent = active ? activeGroup : 'Select a group to customize its appearance';
    panel.querySelector('.art-fields').hidden = !active;
    panel.querySelector('p').hidden = !active;
    status.textContent = '';
    failedUpload = null;
    retryArtwork.hidden = true;
    header.hidden = logo.hidden = true;
    logo.removeAttribute('src');
    header.style.backgroundImage = '';
    header.querySelector('strong').textContent = active ? activeGroup : '';
    main.style.removeProperty('--group-image');
    const art = active && appState.groupDetails[activeGroup]?.artwork || {};
    const details = active ? ensureGroupDetails(activeGroup) : {};
    const profile = active ? appearanceFor(details) : { accentColor:'#34D399', lineColor:'#3B7058', backgroundColor:'', cardColor:'', backgroundMode:'solid', backgroundImage:'', tintOpacity:12 };
    applyAppearance(profile);
    if (!art.background && !art.banner) fadeBackgroundOut();
    for (const [kind, field] of Object.entries(fields)) {
      if (field.url) URL.revokeObjectURL(field.url);
      field.url = '';
      field.preview.style.backgroundImage = '';
      field.note.textContent = '';
      field.upload.disabled = field.remove.disabled = false;
      // Prefer the original background, falling back to an older banner upload.
      const candidates = kind === 'background' ? [art.background, art.banner] : [art.logo];
      const entries = candidates.filter(entry => /^[a-f0-9-]{36}$/.test(entry?.id));
      field.paths = [...new Set(entries.map(pathForEntry))];
      field.remove.hidden = !entries.length;
      field.upload.textContent = entries.length ? 'Replace' : 'Upload';
      field.upload.setAttribute('aria-label', field.upload.textContent + ' group ' + field.label.toLowerCase());
      if (entries.length) void display(kind, field, entries, current);
    }
  }

  function saveColors(event) {
    if (!enabled()) return;
    const details = ensureGroupDetails(activeGroup);
    const profile = appearanceFor(details);
    if (event?.target?.matches('[id$="-text-color"]')) autoContrast.checked = false;
    profile.accentColor = accentColor.value;
    profile.lineColor = lineColor.value;
    profile.backgroundColor = backgroundColor.value;
    profile.cardColor = cardColor.value;
    profile.backgroundMode = backgroundMode.value;
    profile.tintOpacity = Number(tintOpacity.value);
    profile.autoContrast = autoContrast.checked;
    profile.primaryTextColor = autoContrast.checked ? '' : primaryTextColor.value;
    profile.secondaryTextColor = autoContrast.checked ? '' : secondaryTextColor.value;
    profile.inputTextColor = autoContrast.checked ? '' : inputTextColor.value;
    profile.buttonTextColor = autoContrast.checked ? '' : buttonTextColor.value;
    details.accentColor = profile.accentColor;
    details.lineColor = profile.lineColor;
    details.backgroundColor = profile.backgroundColor;
    details.cardColor = profile.cardColor;
    details.primaryTextColor = profile.primaryTextColor;
    details.secondaryTextColor = profile.secondaryTextColor;
    details.inputTextColor = profile.inputTextColor;
    details.buttonTextColor = profile.buttonTextColor;
    saveState();
    applyAppearance(profile);
    if (!profile.autoContrast) {
      const defaults = themeDefaults();
      const page = profile.backgroundColor || defaults.page;
      const card = profile.cardColor || defaults.card;
      const ratios = [
        contrastRatio(profile.primaryTextColor, card),
        contrastRatio(profile.secondaryTextColor, page),
        contrastRatio(profile.inputTextColor, card),
        contrastRatio(profile.buttonTextColor, profile.accentColor)
      ];
      if (ratios.some(ratio => ratio < 4.5)) status.textContent = 'Warning: one or more text colors may be difficult to read.';
    }
    window.clearTimeout(appearanceSaveTimer);
    appearanceSaveTimer = window.setTimeout(async () => {
      await flushWorkspaceSync();
    }, 450);
  }

  function resetAppearance(mode) {
    if (!enabled()) return;
    const details = ensureGroupDetails(activeGroup);
    details.appearance ||= {};
    const defaults = mode === 'light' ? { page:'#F3F7F4', card:'#FFFFFF', accent:'#065F46', line:'#D8E5DD' } : { page:'#101714', card:'#1B2821', accent:'#34D399', line:'#314239' };
    const image = (details.artwork?.background || details.artwork?.banner)?.id || '';
    details.appearance[mode] = { accentColor:defaults.accent, lineColor:defaults.line, backgroundColor:defaults.page, cardColor:defaults.card, backgroundMode:image ? 'image' : 'solid', backgroundImage:image, tintOpacity:12, primaryTextColor:'', secondaryTextColor:'', inputTextColor:'', buttonTextColor:'', autoContrast:true };
    saveState();
    applyAppearance(appearanceFor(details));
    window.clearTimeout(appearanceSaveTimer);
    appearanceSaveTimer = window.setTimeout(async () => {
      await flushWorkspaceSync();
    }, 450);
  }

  accentColor.addEventListener('input', saveColors);
  lineColor.addEventListener('input', saveColors);
  backgroundColor.addEventListener('input', saveColors);
  cardColor.addEventListener('input', saveColors);
  backgroundMode.addEventListener('change', saveColors);
  tintOpacity.addEventListener('input', saveColors);
  primaryTextColor.addEventListener('input', saveColors);
  secondaryTextColor.addEventListener('input', saveColors);
  inputTextColor.addEventListener('input', saveColors);
  buttonTextColor.addEventListener('input', saveColors);
  autoContrast.addEventListener('change', saveColors);
  resetLightAppearance.addEventListener('click', () => resetAppearance('light'));
  resetDarkAppearance.addEventListener('click', () => resetAppearance('dark'));
  retryArtwork.addEventListener('click', () => {
    if (failedUpload) void change(failedUpload.kind, failedUpload.file, failedUpload.limit);
  });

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
    field.note.textContent = entry.synced || downloaded ? 'Image uploaded' : 'Saved in this browser only';
    field.url = URL.createObjectURL(blob);
    const css = 'url("' + field.url + '")';
    field.preview.style.backgroundImage = css;
    header.hidden = false;
    if (kind === 'background') {
      const profile = appearanceFor(ensureGroupDetails(activeGroup));
      profile.backgroundImage = entry.id;
      if (profile.backgroundMode === 'solid') {
        header.hidden = true;
        return;
      }
      header.style.backgroundImage = `linear-gradient(90deg,color-mix(in srgb,var(--theme-group-page) 88%,transparent),transparent),${css}`;
      fadeBackground(css, profile);
    } else {
      logo.src = field.url;
      logo.hidden = false;
    }
  }
  render.retryCleanup = retryCleanup;
  render.applyTheme = () => {
    if (!enabled()) return;
    applyAppearance(appearanceFor(ensureGroupDetails(activeGroup)));
  };
  return render;
})();
