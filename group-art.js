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
    const extension = String(file.name || '').toLowerCase().split('.').pop();
    const validType = ['image/png','image/jpeg','image/webp'].includes(file.type) || ['png','jpg','jpeg','webp'].includes(extension);
    if (!validType || file.size > 5242880) throw pipelineError('validation', 'Choose a PNG, JPEG or WebP file up to 5 MB.');
    const image = await createImageBitmap(file).catch(() => null);
    if (!image) throw pipelineError('conversion', 'The selected image could not be decoded by this browser.');
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, limit / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw pipelineError('conversion', 'The browser could not create an image conversion canvas.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .85));
    if (!blob || blob.type !== 'image/webp') throw pipelineError('conversion', 'The browser could not convert this image to WebP.');
    if (blob.size > 5242880) throw pipelineError('validation', 'The converted WebP image is larger than 5 MB.');
    return blob;
  }

  const bucket = () => supabaseClient.storage.from(ARTWORK_BUCKET);
  const pathFor = (id, extension = '') => remoteWorkspaceUserId + '/' + id + extension;
  const pathForEntry = entry => pathFor(entry.id, entry.extension ? `.${entry.extension}` : '');
  const enabled = () => isAuthenticated && remoteWorkspaceUserId && activeGroup !== 'No Group';

  function pipelineError(stage, message, cause) {
    const error = new Error(message);
    error.artworkStage = stage;
    if (cause) error.cause = cause;
    return error;
  }

  function storageErrorDetails(error) {
    const source = error?.storageError || error?.cause || error || {};
    const rawMessage = String(source.message || error?.message || 'Unknown storage error');
    const message = rawMessage.replace(/(Bearer\s+)[^\s]+/gi, '$1[redacted]').replace(/eyJ[a-zA-Z0-9._-]+/g, '[redacted]').replace(/https?:\/\/[^\s]+/g, '[url redacted]').slice(0, 240);
    const status = Number(source.statusCode || source.status || error?.status || 0) || 0;
    const code = String(source.code || source.error || error?.code || '').replace(/[^a-z0-9_.-]/gi, '').slice(0, 80);
    const text = `${code} ${message}`.toLowerCase();
    const stage = error?.artworkStage || 'storage';
    const kind = stage === 'validation' ? 'file-restriction'
      : error?.artworkStage === 'conversion' ? 'conversion'
      : stage === 'storage-upload' && error?.cause instanceof TypeError ? 'network'
      : /bucket|no such bucket|not found/.test(text) || status === 404 ? 'missing-bucket'
      : /permission|forbidden|row-level|policy|unauthorized|not allowed/.test(text) || status === 401 || status === 403 ? 'permission'
      : /jwt|token|session|auth/.test(text) ? 'authentication'
      : /size|large|mime|type|content|extension|413/.test(text) || status === 413 ? 'file-restriction'
      : /network|fetch|offline|failed to fetch/.test(text) || error instanceof TypeError ? 'network'
      : 'unknown';
    return { stage, kind, message, status, code };
  }

  function friendlyStorageError(details) {
    if (details.kind === 'missing-bucket') return 'Artwork storage is not configured yet. Ask the project owner to run the artwork storage migration.';
    if (details.kind === 'permission') return 'Artwork storage denied access for this account. The private bucket policies need to be checked.';
    if (details.kind === 'authentication') return 'Your sign-in session expired. Sign in again, then retry the upload.';
    if (details.kind === 'file-restriction') return 'This file was rejected. Use a PNG, JPEG, or WebP image up to 5 MB.';
    if (details.kind === 'conversion') return 'The browser could not convert this image. Try a different PNG, JPEG, or WebP file.';
    if (details.kind === 'network') return 'Artwork storage could not be reached. Check your connection and retry.';
    return 'Artwork upload failed. Check the developer log for safe diagnostic details, then retry.';
  }

  function logStorageError(action, details) {
    if (typeof addDebugLog === 'function') addDebugLog(`Artwork ${action} failed · stage=${details.stage} kind=${details.kind} status=${details.status || '—'} code=${details.code || '—'} message=${details.message}`);
  }

  async function verifyArtworkOwner() {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw pipelineError('authentication', 'Could not verify the signed-in artwork owner.', error);
    const userId = data.session?.user?.id || '';
    if (!userId || userId !== remoteWorkspaceUserId) throw pipelineError('authentication', 'Your account session does not match the artwork workspace. Sign in again.');
    return userId;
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
      fadeBackground(fields.background.url, profile);
    }
  }

  async function change(kind, file, limit) {
    if (!enabled()) return;
    const current = revision;
    const previous = fields[kind].paths;
    const previousEntry = ensureGroupDetails(activeGroup).artwork[kind] || null;
    let pendingPath = '';
    const controls = panel.querySelectorAll('button');
    controls.forEach(button => button.disabled = true);
    status.textContent = 'Saving…';
    try {
      let entry;
      if (file) {
        const blob = await resize(file, limit);
        if (current !== revision) return;
        const id = crypto.randomUUID();
        const ownerId = await verifyArtworkOwner();
        const path = `${ownerId}/${id}.webp`;
        pendingPath = path;
        await localImage(path, blob).catch(error => { throw pipelineError('indexeddb', 'The local artwork cache could not be updated.', error); });
        if (current !== revision) return;
        const result = await bucket().upload(path, blob, { contentType: 'image/webp', upsert: false }).catch(error => { throw pipelineError('storage-upload', 'Artwork storage could not be reached.', error); });
        if (result.error) {
          const uploadError = new Error(result.error.message || 'Storage upload failed');
          uploadError.storageError = result.error;
          uploadError.artworkStage = 'storage-upload';
          throw uploadError;
        }
        entry = { id, extension: 'webp', synced: true };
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
      if (!saved) {
        const details = pipelineError('workspace-sync', 'The artwork uploaded, but the workspace record could not be synchronized.');
        logStorageError('workspace-sync', storageErrorDetails(details));
        const artwork = ensureGroupDetails(activeGroup).artwork;
        if (previousEntry) artwork[kind] = previousEntry;
        else delete artwork[kind];
        saveState();
        if (pendingPath) {
          void localImage(pendingPath, null).catch(() => {});
          void bucket().remove([pendingPath]).catch(() => {});
        }
        failedUpload = file ? { kind, file, limit } : null;
        retryArtwork.hidden = !failedUpload;
        status.textContent = 'Artwork uploaded locally, but account sync failed. Your existing artwork was kept.';
        return;
      }
      pendingPath = '';
      failedUpload = null;
      retryArtwork.hidden = true;
      render();
      if (!saved) status.textContent = 'Workspace sync failed. Try saving again before signing out.';
      if (previous.length && (!entry || entry.synced)) {
        for (const path of previous) void localImage(path, null).catch(() => {});
        void bucket().remove(previous).catch(() => {});
      }
    } catch (error) {
      const details = storageErrorDetails(error);
      logStorageError('upload', details);
      if (pendingPath) {
        void localImage(pendingPath, null).catch(() => {});
        void bucket().remove([pendingPath]).catch(() => {});
      }
      if (current === revision) {
        status.textContent = friendlyStorageError(details);
        failedUpload = file ? { kind, file, limit } : null;
        retryArtwork.hidden = !failedUpload;
      }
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
    details.appearance[mode] = { accentColor:defaults.accent, lineColor:defaults.line, backgroundColor:defaults.page, cardColor:defaults.card, backgroundMode:image ? 'image' : 'solid', backgroundImage:image, tintOpacity:12, primaryTextColor:'', secondaryTextColor:'', inputTextColor:'', buttonTextColor:'', autoContrast:true };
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
