// These scripts share the app's classic-script scope. Never retain request values.
const byteSize = value => new TextEncoder().encode(typeof value === 'string' ? value : JSON.stringify(value)).length;
let authMetrics = {};
let workspaceSession;
const syncButton = document.querySelector('#sync-status');

function measureSession(session) {
  const token = session?.access_token || '';
  const metadata = session?.user?.user_metadata || {};
  authMetrics = { tokenBytes: byteSize(token), metadataBytes: byteSize(metadata),
    authorizationBytes: token ? byteSize(token) + 7 : 0,
    legacyBytes: metadata.modlogsWorkspace ? byteSize(metadata.modlogsWorkspace) : 0 };
  if (session) addDebugLog('Auth sizes ' + JSON.stringify(authMetrics));
}

async function measuredFetch(input, init) {
  const headers = new Headers(init?.headers || input.headers);
  const sizes = { authorizationBytes: byteSize(headers.get('authorization') || ''), otherMaxBytes: 0 };
  for (const [key, value] of headers) {
    if (key !== 'authorization') sizes.otherMaxBytes = Math.max(sizes.otherMaxBytes, byteSize(value));
  }
  const response = await fetch(input, init);
  if (!response.ok || sizes.otherMaxBytes > 1024 || sizes.authorizationBytes > 8192) {
    addDebugLog('Request sizes ' + JSON.stringify({ ...sizes, status: response.status }));
  }
  // Storage SDKs can lose the status when a proxy returns HTML/plain text.
  if (response.status === 431 || (!response.ok && !response.headers.get('content-type')?.includes('json'))) {
    const code = response.status === 431 ? (await response.json().catch(() => null))?.code : undefined;
    return Response.json({ statusCode: response.status, code, message: 'HTTP ' + response.status }, { status: response.status });
  }
  return response;
}

function syncError(operation, stage, error = {}, http = 0) {
  const status = Number(error.statusCode || error.status || error.originalError?.status || http) || 0;
  const raw = String(error.message || '');
  const candidate = String(error.code || error.error || '');
  const code = /^(?:[A-Z0-9]{5}|PGRST\d+|NoSuchBucket|NoSuchKey|AccessDenied|InvalidJWT|InvalidMimeType|EntityTooLarge|InvalidRequest|ResourceAlreadyExists|Duplicate|Unauthorized|TooManyRequests|Conflict|MigrationRequired|InvalidWorkspace|SessionMismatch|InvalidFile|OverLimit|Cancelled|NetworkError|session_not_found|refresh_token_not_found)$/.test(candidate) ? candidate : '';
  const messages = {
    400: 'The server rejected an invalid request.', 401: 'Sign in again to sync your account.',
    403: 'Access denied. Check account permissions and policies.',
    404: 'The requested resource or storage bucket is missing.',
    413: stage === 'storage-upload' ? 'The uploaded image exceeds the storage limit.' : 'The request body exceeds the server limit.',
    415: 'The server does not support this media format.',
    429: 'Too many requests. Wait a moment before retrying.',
    431: 'Your account could not sync because the request headers are too large. Refresh after the workspace migration.'
  };
  const specific = {
    Conflict: 'A newer workspace exists. Select Sync failed to review your local changes.',
    MigrationRequired: 'Workspace migration needs project owner review. Retry after the migration.',
    InvalidWorkspace: 'The saved workspace could not be verified. Sync stopped.',
    SessionMismatch: messages[401], InvalidJWT: messages[401], AccessDenied: messages[403],
    '42501': messages[403], NoSuchBucket: messages[404], NoSuchKey: messages[404],
    InvalidMimeType: messages[415], EntityTooLarge: messages[413],
    InvalidFile: 'Choose a PNG, JPEG or WebP image.', OverLimit: 'Choose an image up to 5 MB.',
    Cancelled: 'The active workspace changed. Retry in the intended group.'
  };
  const local = {
    conversion: 'The browser could not decode or convert this image.',
    indexeddb: 'The local artwork cache is unavailable.',
    'local-storage': 'Local workspace storage is unavailable.',
    authentication: messages[401]
  };
  const message = status === 431 || /request header fields too large/i.test(raw) ? messages[431]
    : specific[code] || messages[status] || (status >= 500 ? 'The server is unavailable. Try again later.'
    : local[stage] || (!navigator.onLine || error instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(raw)
      ? 'Network connection failed. Check your connection and retry.'
      : stage.startsWith('storage') ? 'Artwork storage request failed.' : 'Workspace synchronization failed.'));
  // Only pass through known fixed server phrases. Arbitrary errors can echo private content.
  const safe = /^(?:HTTP \d{3}|request header fields too large|bucket not found|object not found|invalid jwt|failed to fetch|new row violates row-level security policy|mime type image\/(?:webp|png|jpeg) is not supported)$/i.test(raw) ? raw : message;
  addDebugLog(JSON.stringify({ timestamp: new Date().toISOString(), operation, stage, status, code,
    message: safe, ...authMetrics, workspaceBytes: byteSize(workspaceSnapshot()) }));
  return Object.assign(new Error(message), { reported: true, status, code });
}

function showSync(label, detail = '') {
  syncButton.hidden = !workspaceSession;
  syncButton.textContent = !navigator.onLine ? 'Offline' : label;
  syncButton.title = detail || 'Workspace synchronization';
  syncButton.disabled = !detail && navigator.onLine;
  if (detail) showToast(detail);
}

function lockWorkspace(locked) {
  for (const element of document.querySelectorAll('.view:not(#account-view):not(#signin-view), #account-view :is(input,button):not(#auth-sign-out), .sidebar-shift-slot, .sidebar-identity-stack, #theme-toggle')) {
    element.inert = locked;
  }
}

function changeSession(session) {
  const id = session?.user?.id;
  measureSession(session);
  if (id && workspaceSession?.id === id) return workspaceSession.loading;
  clearTimeout(remoteWorkspaceSyncTimer);
  const previous = workspaceSession;
  workspaceSession = null;
  remoteWorkspaceUserId = '';
  if (previous) {
    isAuthenticated = false;
    remoteWorkspaceApplying = true;
    try { resetToLoggedOutDefaults(); } finally { remoteWorkspaceApplying = false; }
  }
  updateAuthUI(session);
  lockWorkspace(Boolean(id));
  if (!id) { showSync(''); return; }
  const state = workspaceSession = {
    id, key: 'modlogs-workspace:' + id, queue: Promise.resolve(), generation: 0, dirty: false,
    writer: crypto.randomUUID(), revision: 0, ready: false, conflict: false
  };
  state.loading = loadWorkspaceFromAccount(state, session);
  return state.loading;
}

function cacheWorkspace(state) {
  try {
    const prior = JSON.parse(localStorage.getItem(state.key));
    if (prior && prior.writer !== state.writer && (prior.pending || prior.revision > state.revision)) {
      // Keep a recoverable copy if two local tabs are editing concurrently.
      localStorage.setItem(state.key + ':recovery:' + prior.writer, JSON.stringify(prior.data));
    }
    localStorage.setItem(state.key, JSON.stringify({ writer:state.writer, revision: state.revision, pending: state.dirty, data: workspaceSnapshot() }));
    state.cacheFailed = false;
  } catch (error) {
    if (!state.cacheFailed) showToast(syncError('workspace', 'local-storage', error).message);
    state.cacheFailed = true;
  }
}

function scheduleWorkspaceSync() {
  const state = workspaceSession;
  if (!state?.ready || remoteWorkspaceApplying) return;
  state.dirty = true;
  state.generation++;
  cacheWorkspace(state);
  clearTimeout(remoteWorkspaceSyncTimer);
  if (state.conflict) return;
  showSync('Pending changes');
  remoteWorkspaceSyncTimer = setTimeout(flushWorkspaceSync, 700);
}

function enqueueSave(state, task) {
  const result = state.queue.then(task);
  state.queue = result.catch(() => false);
  return result;
}

function flushWorkspaceSync() {
  clearTimeout(remoteWorkspaceSyncTimer);
  const state = workspaceSession;
  if (!state?.ready) return Promise.resolve(false);
  return enqueueSave(state, async () => {
    if (workspaceSession !== state || state.conflict) return false;
    if (!state.dirty) return true;
    try { await writeWorkspace(state); return true; } catch { return false; }
  });
}

async function writeWorkspace(state, artwork) {
  if (state !== workspaceSession || !state.ready || state.conflict || (artwork && !artwork.valid())) {
    throw syncError('save', 'workspace-sync', {code: state.conflict ? 'Conflict' : 'Cancelled'});
  }
  const generation = state.generation;
  const data = workspaceSnapshot();
  data.writeId = crypto.randomUUID();
  if (artwork) artwork.apply(data);
  showSync('Saving…');
  let result;
  try {
    const table = supabaseClient.from('user_workspaces');
    const query = state.revision
      ? table.update({ workspace_data: data }).eq('user_id', state.id).eq('revision', state.revision)
      : table.insert({ user_id: state.id, workspace_data: data });
    result = await query.select('revision').maybeSingle();
    if (result.error) throw result.error;
    if (result.data?.revision !== state.revision + 1) throw { code: 'Conflict' };
  } catch (error) {
    // Resolve a lost acknowledgement with one read. A write ID distinguishes
    // our commit from another browser winning the same revision.
    if (state === workspaceSession && (!result?.status || result.status >= 500 || result.status === 408)) {
      try {
        const check = await readWorkspace(state);
        if (check?.revision === state.revision + 1 && check.workspace_data?.writeId === data.writeId) {
          confirmSave(state, artwork, generation, check.revision);
          return;
        }
      } catch { /* Keep the original error and the pending local snapshot. */ }
    }
    if (error.code === '23505') error = { code: 'Conflict' };
    const failure = syncError(artwork ? 'artwork' : 'save', 'workspace-sync', error, result?.status);
    if (state === workspaceSession) {
      state.conflict = failure.code === 'Conflict';
      showSync('Sync failed', failure.message);
    }
    throw failure;
  }
  confirmSave(state, artwork, generation, result.data.revision);
}

function confirmSave(state, artwork, generation, revision) {
  if (state !== workspaceSession) return;
  state.revision = revision;
  state.needsRead = false;
  if (artwork) artwork.apply(appState);
  state.dirty = generation !== state.generation;
  cacheWorkspace(state);
  if (!artwork && !state.dirty) renderGroupArtwork.retryCleanup(state, appState);
  showSync(state.dirty ? 'Pending changes' : 'Synced');
}

async function readWorkspace(state) {
  const result = await supabaseClient.from('user_workspaces').select('revision,workspace_data,schema_version')
    .eq('user_id', state.id).maybeSingle();
  if (result.error) throw syncError('load', 'workspace-read', result.error, result.status);
  return result.data;
}

async function loadWorkspaceFromAccount(state, session) {
  if (state.reading) return;
  state.reading = true;
  lockWorkspace(true);
  showSync('Loading…');
  let cache;
  try {
    cache = JSON.parse(localStorage.getItem(state.key));
  } catch (error) { showToast(syncError('load', 'local-storage', error).message); }
  let row;
  try {
    if (!session) session = (await supabaseClient.auth.getSession()).data.session;
    if (session?.user.id !== state.id) throw {code:'SessionMismatch'};
    const legacy = Object.hasOwn(session.user.user_metadata || {}, 'modlogsWorkspace');
    state.hadLegacy ||= legacy;
    if (legacy || byteSize(session.access_token) > 8192) {
      const refreshed = await supabaseClient.auth.refreshSession();
      if (refreshed.error) throw syncError('load', 'authentication', refreshed.error);
      session = refreshed.data.session;
      if (session?.user.id !== state.id) throw {code:'SessionMismatch'};
      measureSession(session);
      if (Object.hasOwn(session.user.user_metadata || {}, 'modlogsWorkspace')) throw {code:'MigrationRequired'};
    }
    if (state !== workspaceSession) return;
    row = await readWorkspace(state);
    if (state !== workspaceSession) return;
    if (row && (row.schema_version !== 1 || !row.revision || !normalizedRemoteWorkspace(row.workspace_data))) throw {code:'InvalidWorkspace'};
    if (cache?.pending || cache?.revision > (row?.revision || 0)) {
      state.conflict = cache.revision !== (row?.revision || 0);
      restoreWorkspace(state, cache.data, cache.revision);
      state.writer = cache.writer || state.writer;
      state.dirty = true;
      if (state.conflict) throw {code:'Conflict'};
      scheduleWorkspaceSync();
    } else if (row) {
      restoreWorkspace(state, row.workspace_data, row.revision);
      state.dirty = false;
      cacheWorkspace(state);
      renderGroupArtwork.retryCleanup(state, row.workspace_data);
      showSync('Synced');
    } else {
      if (state.revision || state.hadLegacy) throw {code:'InvalidWorkspace'};
      // Only a successful empty read authorizes first-time initialization.
      // Unowned legacy browser data may belong to a different account.
      // Keep it local and let the owner import a backup explicitly.
      restoreWorkspace(state, {groups:{'No Group':[]}, activeGroup:'No Group'}, 0);
      scheduleWorkspaceSync();
      await flushWorkspaceSync();
    }
  } catch (error) {
    if (state !== workspaceSession) return;
    const failure = error.reported ? error : syncError('load', 'workspace-read', error);
    if (!state.ready && cache && normalizedRemoteWorkspace(cache.data)) {
      restoreWorkspace(state, cache.data, cache.revision);
      state.dirty = cache.pending;
      state.needsRead = true;
    }
    showSync('Sync failed', failure.message);
  } finally {
    state.reading = false;
    if (state === workspaceSession) lockWorkspace(!state.ready);
  }
}

function restoreWorkspace(state, data, revision) {
  const remote = normalizedRemoteWorkspace(data);
  if (!remote) throw {code:'InvalidWorkspace'};
  remoteWorkspaceUserId = state.id;
  state.revision = revision;
  applyRemoteWorkspace(remote);
  state.ready = true;
  state.needsRead = false;
}

async function retryWorkspace() {
  const state = workspaceSession;
  if (!state || state.reading || !navigator.onLine) return;
  if (state.conflict) {
    if (!confirm('Another workspace revision exists. Download your local backup and load the server copy? Cancel to keep working locally.')) return;
    exportData();
    try {
      localStorage.setItem(state.key + ':recovery:' + Date.now(), JSON.stringify(workspaceSnapshot()));
      localStorage.removeItem(state.key);
    } catch (error) { showToast(syncError('backup','local-storage',error).message); return; }
    state.conflict = false;
    state.ready = false;
    state.dirty = false;
  }
  await state.queue;
  if (state !== workspaceSession || state.reading || state.conflict) return;
  if (state.dirty && state.ready && (!state.needsRead || state.cacheFailed)) return flushWorkspaceSync();
  state.loading = loadWorkspaceFromAccount(state);
  return state.loading;
}
syncButton.onclick = retryWorkspace;
window.addEventListener('offline', () => { if (workspaceSession) showSync('Offline'); });
window.addEventListener('online', () => {
  if (workspaceSession?.conflict) showSync('Sync failed', 'Select Sync failed to review your changes.');
  else void retryWorkspace();
});
