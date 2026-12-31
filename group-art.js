const renderGroupArtwork = (() => {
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
  const backgroundLayers = [];
  const fields = {};
  let revision = 0;
  let database;
  let appearanceSaveTimer;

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
      tintOpacity: Number.isFinite(Number(details.tintOpacity)) ? Number(details.tintOpacity) : 12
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
    if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 5242880)
      throw Error('Choose a PNG, JPEG or WebP file up to 5 MB.');
    const image = await createImageBitmap(file).catch(() => null);
    if (!image) throw Error('Cannot read this image. Try another file.');
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, limit / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .85));
    if (!blob || blob.size > 5242880) throw Error('Choose a smaller image.');
    return blob;
  }

  const bucket = () => supabaseClient.storage.from('modlogs-art');
  const pathFor = id => remoteWorkspaceUserId + '/' + id;
  const enabled = () => isAuthenticated && remoteWorkspaceUserId && activeGroup !== 'No Group';

  function contrastFor(hex) {
    const value = String(hex || '').replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(value)) return '#07140F';
    const channels = [0, 2, 4].map(index => parseInt(value.slice(index, index + 2), 16) / 255).map(channel => channel <= .03928 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
    const luminance = .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
    return luminance > .48 ? '#07140F' : '#F8FFFB';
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
    applyThemeTokens(profile.accentColor, profile.lineColor);
    root.style.setProperty('--theme-group-page', page);
    root.style.setProperty('--theme-group-card', card);
    if (accentColor) accentColor.value = profile.accentColor;
    if (lineColor) lineColor.value = profile.lineColor;
    if (backgroundColor) backgroundColor.value = page;
    if (cardColor) cardColor.value = card;
    if (backgroundMode) backgroundMode.value = profile.backgroundMode;
    if (tintOpacity) tintOpacity.value = String(profile.tintOpacity);
    if (tintOpacityValue) tintOpacityValue.value = `${profile.tintOpacity}%`;
    const layer = currentLayer();
    if (layer) {
      layer.style.backgroundColor = page;
      layer.style.backgroundImage = layerStyle(profile, layer.dataset.backgroundCss);
    }
    if (profile.backgroundMode === 'solid') {
      fadeBackgroundOut();
    } else if (!layer && fields.background?.url && profile.backgroundImage) {
      fadeBackground(fields.background.url, profile);
    }
  }

  async function change(kind, file, limit) {
    if (!enabled()) return;
    const current = revision;
    const previous = fields[kind].paths;
    const controls = panel.querySelectorAll('button');
    controls.forEach(button => button.disabled = true);
    status.textContent = 'Saving…';
    try {
      let entry;
      if (file) {
        const blob = await resize(file, limit);
        if (current !== revision) return;
        const id = crypto.randomUUID();
        const path = pathFor(id);
        await localImage(path, blob);
        if (current !== revision) return;
        const synced = await bucket().upload(path, blob).then(result => !result.error, () => false);
        if (!synced) throw Error('Could not sync this image to your account. Check the artwork storage setup and try again.');
        entry = { id, synced };
      }
      if (current !== revision || !enabled()) return;
      const artwork = ensureGroupDetails(activeGroup).artwork;
      if (kind === 'background') delete artwork.banner;
      if (entry) artwork[kind] = entry;
      else delete artwork[kind];
      if (kind === 'background') {
        const profile = appearanceFor(ensureGroupDetails(activeGroup));
        profile.backgroundImage = entry?.id || '';
      }
      saveState();
      const saved = await flushWorkspaceSync().catch(() => false);
      if (current !== revision) return;
      render();
      if (!saved) status.textContent = 'Workspace sync failed. Try saving again before signing out.';
      if (previous.length && saved && (!entry || entry.synced)) {
        for (const path of previous) void localImage(path, null).catch(() => {});
        void bucket().remove(previous).catch(() => {});
      }
    } catch (error) {
      if (current === revision) status.textContent = error.message;
    } finally {
      if (current === revision) controls.forEach(button => button.disabled = false);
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
    const current = ++revision;
    const active = Boolean(enabled());
    panel.hidden = !isAuthenticated;
    panel.querySelector('h2').textContent = active ? activeGroup : 'Select a group to customize its appearance';
    panel.querySelector('.art-fields').hidden = !active;
    panel.querySelector('p').hidden = !active;
    status.textContent = '';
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
      field.preview.style.backgroundImage = '';
      field.note.textContent = '';
      field.upload.disabled = field.remove.disabled = false;
      // Prefer the original background, falling back to an older banner upload.
      const candidates = kind === 'background' ? [art.background, art.banner] : [art.logo];
      const entries = candidates.filter(entry => /^[a-f0-9-]{36}$/.test(entry?.id));
      field.paths = [...new Set(entries.map(entry => pathFor(entry.id)))];
      field.remove.hidden = !entries.length;
      field.upload.textContent = entries.length ? 'Replace' : 'Upload';
      field.upload.setAttribute('aria-label', field.upload.textContent + ' group ' + field.label.toLowerCase());
      if (entries.length) void display(kind, field, entries, current);
    }
  }

  function saveColors() {
    if (!enabled()) return;
    const details = ensureGroupDetails(activeGroup);
    const profile = appearanceFor(details);
    profile.accentColor = accentColor.value;
    profile.lineColor = lineColor.value;
    profile.backgroundColor = backgroundColor.value;
    profile.cardColor = cardColor.value;
    profile.backgroundMode = backgroundMode.value;
    profile.tintOpacity = Number(tintOpacity.value);
    details.accentColor = profile.accentColor;
    details.lineColor = profile.lineColor;
    details.backgroundColor = profile.backgroundColor;
    details.cardColor = profile.cardColor;
    saveState();
    applyAppearance(profile);
    window.clearTimeout(appearanceSaveTimer);
    appearanceSaveTimer = window.setTimeout(async () => {
      const saved = await flushWorkspaceSync().catch(() => false);
      if (!saved) status.textContent = 'Appearance saved here, but account sync failed.';
    }, 450);
  }

  function resetAppearance(mode) {
    if (!enabled()) return;
    const details = ensureGroupDetails(activeGroup);
    details.appearance ||= {};
    const defaults = mode === 'light' ? { page:'#F3F7F4', card:'#FFFFFF', accent:'#065F46', line:'#D8E5DD' } : { page:'#101714', card:'#1B2821', accent:'#34D399', line:'#314239' };
    const image = (details.artwork?.background || details.artwork?.banner)?.id || '';
    details.appearance[mode] = { accentColor:defaults.accent, lineColor:defaults.line, backgroundColor:defaults.page, cardColor:defaults.card, backgroundMode:image ? 'image' : 'solid', backgroundImage:image, tintOpacity:12 };
    saveState();
    applyAppearance(appearanceFor(details));
    window.clearTimeout(appearanceSaveTimer);
    appearanceSaveTimer = window.setTimeout(async () => {
      const saved = await flushWorkspaceSync().catch(() => false);
      if (!saved) status.textContent = 'Appearance reset here, but account sync failed.';
    }, 450);
  }

  accentColor.addEventListener('input', saveColors);
  lineColor.addEventListener('input', saveColors);
  backgroundColor.addEventListener('input', saveColors);
  cardColor.addEventListener('input', saveColors);
  backgroundMode.addEventListener('change', saveColors);
  tintOpacity.addEventListener('input', saveColors);
  resetLightAppearance.addEventListener('click', () => resetAppearance('light'));
  resetDarkAppearance.addEventListener('click', () => resetAppearance('dark'));

  async function display(kind, field, [entry, ...fallback], current) {
    const path = pathFor(entry.id);
    let blob = await localImage(path).catch(() => null);
    let downloaded = false;
    if (current !== revision) return;
    // Always try cloud storage when the local cache is empty. Older artwork
    // records may not have a reliable synced flag, but the account path is
    // enough to safely request the user's private object.
    if (!blob && remoteWorkspaceUserId) {
      blob = await bucket().download(path).then(result => result.data, () => null);
      if (current !== revision) return;
      if (blob) {
        downloaded = true;
        void localImage(path, blob).catch(() => {});
      }
    }
    if (!blob) {
      if (fallback.length) return display(kind, field, fallback, current);
      field.note.textContent = 'Image unavailable on this device.';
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
  render.applyTheme = () => {
    if (!enabled()) return;
    applyAppearance(appearanceFor(ensureGroupDetails(activeGroup)));
  };
  return render;
})();
