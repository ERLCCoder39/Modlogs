const APP_VERSION = '2.3';
const promptInput = document.querySelector('#prompt');
const generatedMessage = document.querySelector('#generated-message');
const resultAction = document.querySelector('#result-action');
const resultTime = document.querySelector('#result-time');
const charCount = document.querySelector('#char-count');
const historyList = document.querySelector('#history-list');
const historyGroups = document.querySelector('#history-groups');
const historyDayFilter = document.querySelector('#history-day-filter');
const historySearch = document.querySelector('#history-search-input');
const historyTotal = document.querySelector('#history-total');
const shiftHistoryList = document.querySelector('#shift-history-list');
const shiftHistoryTotal = document.querySelector('#shift-history-total');
const toast = document.querySelector('#toast');
const todayWarnings = document.querySelector('#today-warnings');
const todayKicks = document.querySelector('#today-kicks');
const todayBans = document.querySelector('#today-bans');
const todayJails = document.querySelector('#today-jails');
const todayMutes = document.querySelector('#today-mutes');
const todayLoads = document.querySelector('#today-loads');
const HISTORY_MAX_AGE = 30 * 24 * 60 * 60 * 1000;
const groupSelect = document.querySelector('#group-select');
const workspaceAvatar = document.querySelector('#workspace-avatar');
const profileNameLabel = document.querySelector('#profile-name-label');
const userAvatar = document.querySelector('#user-avatar');
const topAvatar = document.querySelector('#top-avatar');
const themeToggle = document.querySelector('#theme-toggle');
const fontSizeSelect = document.querySelector('#font-size-select');
const DEV_PASSCODE_HASH = 2322038802;
// Internal safeguard only: shifts automatically finish at 24 hours.
const SHIFT_AUTO_STOP_MS = 24 * 60 * 60 * 1000;
const shiftLabel = document.querySelector('#shift-label');
const shiftTime = document.querySelector('#shift-time');
const startShiftButton = document.querySelector('#start-shift');
const startBreakButton = document.querySelector('#start-break');
const stopBreakButton = document.querySelector('#stop-break');
const stopShiftButton = document.querySelector('#stop-shift');
const resultTitle = document.querySelector('#result-card h2');
const resultMessageBox = document.querySelector('#message-box');
const copyButton = document.querySelector('#copy-button');
const shiftTracker = document.querySelector('#shift-tracker');
const sidebarShiftSlot = document.querySelector('#sidebar-shift-slot');
if (shiftTracker && sidebarShiftSlot) sidebarShiftSlot.append(shiftTracker);
let activeView = 'generator';
const debugEvents = [];

let shiftState;
try {
  shiftState = JSON.parse(localStorage.getItem('modlogs-shift') || 'null') || { status: 'idle', activeMs: 0 };
} catch {
  shiftState = { status: 'idle', activeMs: 0 };
}
let shiftTimer;
let shiftResetTimer;
let shiftHistory = [];
try {
  const savedShiftHistory = JSON.parse(localStorage.getItem('modlogs-shift-history') || '[]');
  shiftHistory = Array.isArray(savedShiftHistory) ? savedShiftHistory : [];
} catch {
  shiftHistory = [];
}
const authEmail = document.querySelector('#auth-email');
const authPassword = document.querySelector('#auth-password');
const authSignInButton = document.querySelector('#auth-sign-in');
const authSignUpButton = document.querySelector('#auth-sign-up');
const authSignOutButton = document.querySelector('#auth-sign-out');
const authMessage = document.querySelector('#auth-message');
const authUser = document.querySelector('#auth-user');
const signinNavItem = document.querySelector('[data-view="signin"]');
const accountNavItem = document.querySelector('[data-view="account"]');
const accountCardTitle = document.querySelector('.account-card h2');
accountNavItem.hidden = true;
groupSelect.disabled = true;
const authResetButton = document.createElement('button');
authResetButton.type = 'button';
authResetButton.id = 'auth-reset';
authResetButton.className = 'small-action modal-secondary';
authResetButton.textContent = 'Forgot password?';
document.querySelector('.signin-actions').append(authResetButton);
accountCardTitle.textContent = 'Create an account';
const accountExistsModal = document.querySelector('#account-exists-modal');
const accountModalSignIn = document.querySelector('#account-modal-sign-in');
const accountModalTryAgain = document.querySelector('#account-modal-try-again');
const accountModalClose = document.querySelector('#account-modal-close');
const rateLimitModal = document.querySelector('#rate-limit-modal');
const rateLimitClose = document.querySelector('#rate-limit-close');
const firstStartModal = document.querySelector('#first-start-modal');
const firstStartSettings = document.querySelector('#first-start-settings');
const firstStartClose = document.querySelector('#first-start-close');
const clearHistoryModal = document.querySelector('#clear-history-modal');
const confirmClearHistoryButton = document.querySelector('#confirm-clear-history');
const cancelClearHistoryButton = document.querySelector('#cancel-clear-history');
const clearHistoryKicker = document.querySelector('#clear-history-kicker');
let pendingConfirmAction = null;
const privacyModal = document.querySelector('#privacy-modal');
const closePrivacyButton = document.querySelector('#close-privacy');
const privacyLink = document.querySelector('.footer a[href="#privacy"]');
let supabaseClient = null;
let isAuthenticated = false;
let remoteWorkspaceSyncTimer;
let remoteWorkspaceApplying = false;
let remoteWorkspaceUserId = '';

function knownAccountEmails() {
  try {
    const emails = JSON.parse(localStorage.getItem('modlogs-account-emails') || '[]');
    return Array.isArray(emails) ? emails : [];
  } catch {
    return [];
  }
}
function rememberAccountEmail(email) {
  const emails = knownAccountEmails();
  if (!emails.includes(email)) localStorage.setItem('modlogs-account-emails', JSON.stringify([...emails, email]));
}
function forgetAccountEmail(email) {
  const nextEmails = knownAccountEmails().filter((knownEmail) => knownEmail !== email);
  localStorage.setItem('modlogs-account-emails', JSON.stringify(nextEmails));
}
function hideCreateAccountButtons() {
  authSignUpButton.hidden = true;
  authSignUpButton.dataset.suppressed = 'true';
  const homeCreateAccount = document.querySelector('#create-account');
  if (homeCreateAccount) { homeCreateAccount.hidden = true; homeCreateAccount.dataset.suppressed = 'true'; }
}
function showAccountExistsModal() { hideCreateAccountButtons(); accountExistsModal.hidden = false; accountModalClose.focus(); }
function hideAccountExistsModal() { accountExistsModal.hidden = true; }
function showRateLimitModal() { rateLimitModal.hidden = false; rateLimitClose.focus(); }
function hideRateLimitModal() { rateLimitModal.hidden = true; }
function isExistingAccountError(error) {
  const text = `${error?.code || ''} ${error?.message || ''}`.toLowerCase();
  return /already registered|already exists|user already|email.*already|email_address_exists|user_already_exists/.test(text);
}
function isEmailRateLimitError(error) {
  const text = `${error?.code || ''} ${error?.message || ''}`.toLowerCase();
  return /rate limit exceeded|over_email_send_rate_limit|email.*rate limit/.test(text);
}

function workspaceSnapshot() {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    activeGroup,
    profile: { name: appState.profile.name || 'User' },
    groups: Object.fromEntries(Object.entries(appState.groups).map(([name, entries]) => [name, Array.isArray(entries) ? entries.slice(0, 500) : []])),
    shiftHistory: Array.isArray(shiftHistory) ? shiftHistory.slice(0, 100) : [],
    shiftState: { ...shiftState }
  };
}

function scheduleWorkspaceSync() {
  if (!isAuthenticated || !supabaseClient || remoteWorkspaceApplying) return;
  window.clearTimeout(remoteWorkspaceSyncTimer);
  remoteWorkspaceSyncTimer = window.setTimeout(() => { syncWorkspaceToAccount(); }, 700);
}

async function syncWorkspaceToAccount() {
  if (!isAuthenticated || !supabaseClient || remoteWorkspaceApplying) return;
  const { error } = await supabaseClient.auth.updateUser({ data: { modlogsWorkspace: workspaceSnapshot() } });
  if (error) addDebugLog(`Account workspace sync failed: ${error.message}`);
}

function normalizedRemoteWorkspace(value) {
  if (!value || typeof value !== 'object' || !value.groups || typeof value.groups !== 'object') return null;
  const groups = Object.fromEntries(Object.entries(value.groups).filter(([name, entries]) => typeof name === 'string' && name.trim() && Array.isArray(entries)).map(([name, entries]) => [name, entries.slice(0, 500)]));
  if (!Object.keys(groups).length) return null;
  const profileName = typeof value.profile?.name === 'string' && value.profile.name.trim() ? value.profile.name.trim() : 'User';
  return { groups, activeGroup: groups[value.activeGroup] ? value.activeGroup : Object.keys(groups)[0], profile: { name: profileName }, shiftHistory: Array.isArray(value.shiftHistory) ? value.shiftHistory.slice(0, 100) : null, shiftState: value.shiftState && typeof value.shiftState === 'object' ? value.shiftState : null };
}

async function loadWorkspaceFromAccount(session) {
  const remote = normalizedRemoteWorkspace(session?.user?.user_metadata?.modlogsWorkspace);
  remoteWorkspaceUserId = session?.user?.id || '';
  if (!remote) {
    scheduleWorkspaceSync();
    return;
  }
  remoteWorkspaceApplying = true;
  try {
    appState.groups = remote.groups;
    appState.activeGroup = remote.activeGroup;
    appState.profile = { ...appState.profile, ...remote.profile };
    activeGroup = remote.activeGroup;
    history = appState.groups[activeGroup] || [];
    if (remote.shiftHistory) shiftHistory = remote.shiftHistory;
    if (remote.shiftState && ['idle', 'working', 'break', 'finished'].includes(remote.shiftState.status)) shiftState = remote.shiftState;
    saveState();
    saveShiftHistory();
    renderGroupSelect();
    renderProfile();
    renderSettings();
    renderHistory();
    renderHistoryView();
    renderShiftHistory();
    renderShiftTracker();
  } finally {
    remoteWorkspaceApplying = false;
  }
}

function updateAuthUI(session) {
  isAuthenticated = Boolean(session);
  document.documentElement.dataset.authenticated = session ? 'true' : 'false';
  if (session && profileBeforeAuth.name !== 'User' && appState.profile.name === 'User') {
    appState.profile = { ...appState.profile, name: profileBeforeAuth.name };
    saveState();
    renderProfile();
    renderSettings();
  }
  if (!session) {
    resetToLoggedOutDefaults();
    accountNavItem.hidden = true;
    if (activeView === 'account') {
      switchView('signin');
      window.history.replaceState(null, '', '#signin');
    }
  }
  authEmail.hidden = Boolean(session);
  authPassword.hidden = Boolean(session);
  authSignInButton.hidden = Boolean(session);
  authSignUpButton.hidden = Boolean(session) || authSignUpButton.dataset.suppressed === 'true';
  authResetButton.hidden = Boolean(session);
  signinNavItem.hidden = Boolean(session);
  accountNavItem.hidden = !session;
  if (session) accountNavItem.removeAttribute('hidden');
  else accountNavItem.setAttribute('hidden', '');
  groupSelect.disabled = !session;
  authSignOutButton.hidden = !session;
  authUser.hidden = !session;
  authUser.textContent = session?.user?.email || '';
  authMessage.textContent = session ? 'Signed in.' : 'Not signed in.';
  authMessage.className = `auth-message${session ? ' success' : ''}`;
  accountCardTitle.textContent = session ? 'Account connected' : 'Sign in or create an account';
  if (session && window.location.hash === '#account' && activeView === 'signin') { switchView('account'); }
  const homeCreateAccount = document.querySelector('#create-account');
  const homeActions = document.querySelector('.home-actions');
  if (homeCreateAccount) homeCreateAccount.hidden = Boolean(session) || homeCreateAccount.dataset.suppressed === 'true';
  if (homeActions) homeActions.classList.toggle('account-hidden', Boolean(session));
}
async function initializeEmailAuth() {
  const config = window.MODLOGS_SUPABASE_CONFIG || {};
  if (!window.supabase || !config.url || !config.anonKey) {
    authMessage.textContent = 'Email accounts are not connected yet.';
    updateAuthUI(null);
    return;
  }
  supabaseClient = window.supabase.createClient(config.url, config.anonKey);
  const { data } = await supabaseClient.auth.getSession();
  if (data.session?.user?.email) rememberAccountEmail(data.session.user.email.trim().toLowerCase());
  updateAuthUI(data.session);
  if (data.session) await loadWorkspaceFromAccount(data.session);
  supabaseClient.auth.onAuthStateChange((_event, session) => { updateAuthUI(session); if (session) void loadWorkspaceFromAccount(session); });
}
async function signInWithEmail() {
  if (!supabaseClient) { authMessage.textContent = 'Email accounts are not connected yet.'; return; }
  const { error } = await supabaseClient.auth.signInWithPassword({ email: authEmail.value.trim(), password: authPassword.value });
  authMessage.textContent = error ? error.message : 'Signed in.';
}
async function signUpWithEmail() {
  if (!supabaseClient) { authMessage.textContent = 'Email accounts are not connected yet.'; return; }
  const email = authEmail.value.trim().toLowerCase();
  if (!email || !authPassword.value) { authMessage.textContent = 'Enter an email and password first.'; return; }
  if (knownAccountEmails().includes(email)) { showAccountExistsModal(); return; }
  const options = window.location.protocol === 'file:' ? {} : { emailRedirectTo: `${window.location.origin}${window.location.pathname}` };
  const { data, error } = await supabaseClient.auth.signUp({ email, password: authPassword.value, options });
  if (error && isExistingAccountError(error)) { showAccountExistsModal(); authMessage.textContent = 'This email already has an account. Try signing in.'; return; }
  if (error && isEmailRateLimitError(error)) { authMessage.textContent = 'The email service has reached its sending limit. Please wait before trying again.'; authMessage.className = 'auth-message error'; showRateLimitModal(); return; }
  if (!error && data.user?.identities && data.user.identities.length === 0) { rememberAccountEmail(email); showAccountExistsModal(); authMessage.textContent = 'This email already has an account. Try signing in.'; return; }
  if (!error) rememberAccountEmail(email);
  authMessage.textContent = error ? error.message : data.session ? 'Thank you for creating an account! Your account is ready.' : 'Thank you for creating an account! Please check your confirmation email.';
  authMessage.className = `auth-message${error ? '' : ' success'}`;
}
async function signOutEmail() {
  if (!supabaseClient) return;
  const { error } = await supabaseClient.auth.signOut();
  if (error) authMessage.textContent = error.message;
  if (!error) {
    remoteWorkspaceApplying = true;
    try {
      appState.profile = { ...appState.profile, name: 'User' };
      profileBeforeAuth = { ...appState.profile };
      saveState();
      renderProfile();
      renderSettings();
    } finally {
      remoteWorkspaceApplying = false;
    }
    updateAuthUI(null);
    showToast('Signed out. Profile reset.');
  }
}
async function signInFromTab() {
  if (!supabaseClient) { authMessage.textContent = 'Email accounts are not connected yet.'; authMessage.className = 'auth-message error'; return; }
  const email = authEmail.value.trim().toLowerCase();
  if (!email || !authPassword.value) { authMessage.textContent = 'Enter your email and password first.'; authMessage.className = 'auth-message error'; return; }
  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password: authPassword.value });
  authMessage.textContent = error ? error.message : 'Signed in.';
  authMessage.className = `auth-message${error ? ' error' : ' success'}`;
  if (!error) { updateAuthUI(data.session); await loadWorkspaceFromAccount(data.session); switchView('account'); window.history.replaceState(null, '', '#account'); }
}
async function resetPassword() {
  if (!supabaseClient) { authMessage.textContent = 'Email accounts are not connected yet.'; authMessage.className = 'auth-message error'; return; }
  const email = authEmail.value.trim().toLowerCase();
  if (!email) { authMessage.textContent = 'Enter your email first.'; authMessage.className = 'auth-message error'; return; }
  const options = window.location.protocol === 'file:' ? {} : { redirectTo: `${window.location.origin}${window.location.pathname}#account` };
  const { error } = await supabaseClient.auth.resetPasswordForEmail(email, options);
  authMessage.textContent = error ? error.message : 'Password reset email sent. Check your inbox.';
  authMessage.className = `auth-message${error ? ' error' : ' success'}`;
}

const starterHistory = [];
const savedState = JSON.parse(localStorage.getItem('modforge-state') || 'null');
const legacyHistory = JSON.parse(localStorage.getItem('modforge-history') || 'null');
const appState = savedState || { activeGroup: 'No Group', groups: { 'No Group': legacyHistory || starterHistory }, profile: { name: 'User', role: 'Administrator' } };
appState.groups ||= { 'No Group': starterHistory };
appState.profile ||= { name: 'User', role: 'Administrator' };
if (!Object.keys(appState.groups).length) appState.groups['No Group'] = [];
const oldDemoPrompts = new Set(['warn 1 randomuser_123 RDM', 'kick BuilderMan exploiting', 'ban PixelPilot harassment']);
const oldDemoActions = new Set(['WARNING', 'KICK', 'BAN']);
Object.keys(appState.groups).forEach((groupName) => {
  const entries = appState.groups[groupName];
  if (!Array.isArray(entries)) return;
  appState.groups[groupName] = entries.filter((entry) => !( !entry.message && oldDemoPrompts.has(entry.prompt) && oldDemoActions.has(entry.action) && ['2 min ago', '18 min ago', 'Yesterday'].includes(entry.time) ));
});
if (appState.groups['Northstar RP'] && appState.groups['Northstar RP'].length === 0 && !appState.groups['No Group']) {
  appState.groups['No Group'] = appState.groups['Northstar RP'];
  delete appState.groups['Northstar RP'];
  if (appState.activeGroup === 'Northstar RP') appState.activeGroup = 'No Group';
}
if (appState.profile.name === 'Jordan Davis' && appState.profile.role === 'Administrator') appState.profile.name = 'User';
let profileBeforeAuth = { ...appState.profile };
appState.profile = { ...appState.profile, name: 'User' };
let activeGroup = appState.groups[appState.activeGroup] ? appState.activeGroup : Object.keys(appState.groups)[0];
let history = appState.groups[activeGroup] || [];
function saveState() { appState.activeGroup = activeGroup; appState.groups[activeGroup] = history; localStorage.setItem('modforge-state', JSON.stringify(appState)); scheduleWorkspaceSync(); }
function resetToLoggedOutDefaults() {
  appState.groups = { 'No Group': [] };
  appState.profile = { name: 'User', role: 'Administrator' };
  appState.activeGroup = 'No Group';
  activeGroup = 'No Group';
  history = [];
  profileBeforeAuth = { ...appState.profile };
  localStorage.removeItem('modforge-theme');
  localStorage.removeItem('modlogs-font-size');
  shiftState = { status: 'idle', activeMs: 0, lastResumedAt: null };
  saveShiftState();
  saveState();
  applyTheme('dark');
  applyFontSize('medium');
  renderGroupSelect();
  renderProfile();
  renderSettings();
  renderHistory();
  renderHistoryView();
  renderShiftTracker();
}
function profileInitials(name) { return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U'; }
function renderProfile() { const initials = profileInitials(appState.profile.name); profileNameLabel.textContent = appState.profile.name; if (userAvatar) userAvatar.textContent = initials; topAvatar.textContent = initials; if (workspaceAvatar) workspaceAvatar.textContent = activeGroup.charAt(0).toUpperCase(); }
function renderGroupSelect() { groupSelect.innerHTML = ''; Object.keys(appState.groups).forEach((name) => groupSelect.add(new Option(name, name))); groupSelect.value = activeGroup; }
function loadGroup(name) { saveState(); activeGroup = name; history = appState.groups[activeGroup] || []; history = history.map((item, index) => ({ ...item, createdAt: item.createdAt || new Date().toISOString(), id: item.id || `${item.createdAt || Date.now()}-${index}` })); removeExpiredHistory(); saveState(); renderGroupSelect(); renderProfile(); renderHistory(); renderHistoryView(); renderGroupsList(); addDebugLog(`Switched to group ${name}`); }
history = history.map((item, index) => ({ ...item, createdAt: item.createdAt || new Date().toISOString(), id: item.id || `${item.createdAt || Date.now()}-${index}` }));
function renderGroupsList() {
  const groupList = document.querySelector('#group-list');
  groupList.innerHTML = Object.entries(appState.groups).map(([name, entries]) => `<div class="group-row"><div><strong>${escapeHtml(name)}</strong><small>${entries.length} saved message${entries.length === 1 ? '' : 's'}</small></div><div>${name === activeGroup ? '<span class="active-group-label">Active</span>' : ''}<button type="button" class="delete-group-button" data-delete-group="${escapeHtml(name)}" ${Object.keys(appState.groups).length === 1 ? 'disabled' : ''}>Delete</button></div></div>`).join('');
}
function renderSettings() { document.querySelector('#profile-name-input').value = appState.profile.name; document.querySelector('#group-name-input').value = activeGroup; renderGroupsList(); if (!document.querySelector('#developer-panel').hidden) renderDeveloperPanel(); }
function addDebugLog(message) { debugEvents.unshift(`[${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}] ${message}`); if (debugEvents.length > 30) debugEvents.pop(); if (!document.querySelector('#developer-panel').hidden) renderDeveloperPanel(); }
function renderDeveloperPanel() {
  document.querySelector('#dev-active-group').textContent = activeGroup;
  document.querySelector('#dev-history-count').textContent = history.length;
  document.querySelector('#dev-theme').textContent = document.documentElement.dataset.theme === 'light' ? 'Light' : 'Dark';
  document.querySelector('#dev-view').textContent = activeView;
  const parsed = parsePrompt(promptInput.value);
  document.querySelector('#dev-parser-output').textContent = `Input: ${promptInput.value || '(empty)'}\nPlayer: ${parsed.player}\nAction: ${parsed.action === 'warn' ? `warning ${parsed.level}` : parsed.action}\nReason: ${parsed.reason}\nOutput: ${createMessage(parsed)}`;
  document.querySelector('#dev-group-stats').innerHTML = Object.entries(appState.groups).map(([name, entries]) => `<div class="dev-stat-row"><span>${escapeHtml(name)}</span><strong>${entries.length}</strong></div>`).join('');
  const storageLines = Object.keys(localStorage).map((key) => `${key} · ${String(localStorage.getItem(key)).length} characters`);
  document.querySelector('#dev-storage-output').textContent = storageLines.length ? storageLines.join('\n') : 'No local storage entries.';
  document.querySelector('#dev-log').textContent = debugEvents.length ? debugEvents.join('\n') : 'No events yet.';
}
function hashDeveloperPasscode(value) {
  let hash = 2166136261;
  for (const character of value) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return hash >>> 0;
}
function unlockDeveloperPanel() {
  const input = document.querySelector('#dev-passcode');
  const message = document.querySelector('#dev-message');
  const panel = document.querySelector('#developer-panel');
  const button = document.querySelector('#unlock-dev');
  if (hashDeveloperPasscode(input.value) !== DEV_PASSCODE_HASH) {
    message.textContent = 'Incorrect passcode.';
    message.className = 'dev-message error';
    input.select();
    return;
  }
  if (panel.hidden) {
    panel.hidden = false;
    button.textContent = 'Lock';
    message.textContent = 'Developer access granted.';
    message.className = 'dev-message success';
    input.value = '';
    renderDeveloperPanel();
    addDebugLog('Developer panel unlocked');
    showToast('Developer panel unlocked');
  } else {
    panel.hidden = true;
    button.textContent = 'Unlock';
    message.textContent = 'Developer panel locked.';
    message.className = 'dev-message success';
    input.value = '';
    addDebugLog('Developer panel locked');
    showToast('Developer panel locked');
  }
}
function saveShiftState() { localStorage.setItem('modlogs-shift', JSON.stringify(shiftState)); scheduleWorkspaceSync(); }
function saveShiftHistory() { localStorage.setItem('modlogs-shift-history', JSON.stringify(shiftHistory.slice(0, 100))); scheduleWorkspaceSync(); }
function recordShiftCompletion() {
  const durationMs = Math.min(SHIFT_AUTO_STOP_MS, shiftState.activeMs || 0);
  const entry = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, durationMs, endedAt: new Date().toISOString(), group: activeGroup || 'No Group' };
  shiftHistory = [entry, ...shiftHistory].slice(0, 100);
  saveShiftHistory();
  renderShiftHistory();
}
function renderShiftHistory() {
  if (!shiftHistoryList || !shiftHistoryTotal) return;
  const cutoff = Date.now() - HISTORY_MAX_AGE;
  const current = shiftHistory.filter((item) => {
    const time = new Date(item.endedAt).getTime();
    return Number.isNaN(time) || time >= cutoff;
  });
  if (current.length !== shiftHistory.length) {
    shiftHistory = current;
    saveShiftHistory();
  }
  shiftHistoryTotal.textContent = `${current.length} shift${current.length === 1 ? '' : 's'}`;
  if (!current.length) {
    shiftHistoryList.innerHTML = '<div class="empty-history">No completed shifts yet.</div>';
    return;
  }
  shiftHistoryList.innerHTML = current.slice(0, 8).map((item) => {
    const ended = new Date(item.endedAt);
    const dateText = `${dayLabel(dayKey(ended))} · ${ended.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    return `<div class="shift-history-item"><div><strong>${formatShiftTime(item.durationMs || 0)}</strong><small>${escapeHtml(item.group || 'No Group')}</small></div><div class="shift-history-meta"><span>${dateText}</span><button type="button" class="delete-shift-button" data-delete-shift="${item.id}" aria-label="Delete shift from ${escapeHtml(item.group || 'No Group')}">Delete</button></div></div>`;
  }).join('');
}
function scheduleShiftReset() {
  window.clearTimeout(shiftResetTimer);
  shiftResetTimer = window.setTimeout(() => {
    if (shiftState.status !== 'finished') return;
    shiftState = { status: 'idle', activeMs: 0, lastResumedAt: null };
    saveShiftState();
    renderShiftTracker();
    addDebugLog('Completed shift cleared after 5 seconds');
  }, 5000);
}
function formatShiftTime(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}
function getShiftActiveMs() {
  const runningMs = shiftState.status === 'working' && shiftState.lastResumedAt ? Date.now() - shiftState.lastResumedAt : 0;
  return Math.min(SHIFT_AUTO_STOP_MS, (shiftState.activeMs || 0) + runningMs);
}
function renderShiftTracker() {
  const activeMs = getShiftActiveMs();
  shiftTime.textContent = formatShiftTime(activeMs);
  shiftLabel.textContent = shiftState.status === 'working' ? 'Shift active' : shiftState.status === 'break' ? 'On break' : shiftState.status === 'finished' ? 'Shift complete' : 'Ready to start';
  startShiftButton.hidden = !['idle', 'finished'].includes(shiftState.status);
  startBreakButton.hidden = shiftState.status !== 'working';
  stopBreakButton.hidden = shiftState.status !== 'break';
  stopShiftButton.hidden = !['working', 'break'].includes(shiftState.status);
}
function updateShiftTimer() {
  renderTodayStats();
  if (shiftState.status === 'working' && getShiftActiveMs() >= SHIFT_AUTO_STOP_MS) {
    shiftState.activeMs = SHIFT_AUTO_STOP_MS;
    recordShiftCompletion();
    shiftState.status = 'finished';
    shiftState.lastResumedAt = null;
    saveShiftState();
    renderShiftTracker();
    addDebugLog('Shift reached the 24-hour automatic stop');
    showToast('Shift automatically stopped after 24 hours');
    return;
  }
  renderShiftTracker();
}
function startShift() {
  window.clearTimeout(shiftResetTimer);
  const now = Date.now();
  shiftState = { status: 'working', activeMs: 0, startedAt: now, lastResumedAt: now };
  saveShiftState();
  renderShiftTracker();
  addDebugLog('Started shift');
  showToast('Shift started');
}
function startBreak() {
  if (shiftState.status !== 'working') return;
  shiftState.activeMs = getShiftActiveMs();
  shiftState.status = 'break';
  shiftState.lastResumedAt = null;
  saveShiftState();
  renderShiftTracker();
  addDebugLog('Started break');
  showToast('Break started');
}
function stopBreak() {
  if (shiftState.status !== 'break') return;
  shiftState.status = 'working';
  shiftState.lastResumedAt = Date.now();
  saveShiftState();
  renderShiftTracker();
  addDebugLog('Stopped break');
  showToast('Break ended');
}
function stopShift() {
  if (!['working', 'break'].includes(shiftState.status)) return;
  shiftState.activeMs = getShiftActiveMs();
  shiftState.status = 'finished';
  shiftState.lastResumedAt = null;
  saveShiftState();
  recordShiftCompletion();
  renderShiftTracker();
  addDebugLog(`Stopped shift at ${formatShiftTime(shiftState.activeMs)}`);
  showToast(`Shift stopped at ${formatShiftTime(shiftState.activeMs)}`);
  scheduleShiftReset();
}
function saveProfile() { const name = document.querySelector('#profile-name-input').value.trim() || 'User'; appState.profile = { ...appState.profile, name }; profileBeforeAuth = { ...appState.profile }; saveState(); renderProfile(); renderSettings(); addDebugLog('Saved profile settings'); showToast('Profile saved'); }
function renameGroup() {
  const newName = document.querySelector('#group-name-input').value.trim();
  if (!newName) { showToast('Enter a group name first'); return; }
  if (newName === activeGroup) { showToast('Group name is unchanged'); return; }
  if (appState.groups[newName]) { showToast('That group already exists'); return; }
  appState.groups[newName] = appState.groups[activeGroup];
  delete appState.groups[activeGroup];
  activeGroup = newName;
  saveState();
  renderGroupSelect(); renderProfile(); renderSettings(); addDebugLog(`Renamed group to ${newName}`); showToast('Group renamed');
}
function addGroup() {
  const input = document.querySelector('#new-group-input');
  const name = input.value.trim();
  if (!name) { showToast('Enter a group name first'); return; }
  if (appState.groups[name]) { showToast('That group already exists'); return; }
  appState.groups[name] = [];
  activeGroup = name;
  history = [];
  saveState();
  input.value = '';
  renderGroupSelect(); renderProfile(); renderSettings(); renderHistory(); renderHistoryView(); addDebugLog(`Added group ${name}`); showToast(`${name} added`);
}
function exportData() {
  const payload = { app: 'ModLogs', version: APP_VERSION, exportedAt: new Date().toISOString(), activeGroup, profile: appState.profile, groups: appState.groups };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `modlogs-backup-${new Date().toISOString().slice(0, 10)}.json`; link.click(); URL.revokeObjectURL(link.href); addDebugLog('Exported workspace backup'); showToast('Backup exported');
}
function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      const groups = Object.fromEntries(Object.entries(imported.groups || {}).filter(([name, entries]) => typeof name === 'string' && Array.isArray(entries)));
      if (!Object.keys(groups).length) throw new Error('No groups found');
      showConfirmModal('Import backup?', 'This will replace the current groups and message history with the selected backup.', 'Import backup', 'IMPORT BACKUP', () => {
        appState.groups = groups; appState.profile = imported.profile || appState.profile; activeGroup = groups[imported.activeGroup] ? imported.activeGroup : Object.keys(groups)[0]; history = appState.groups[activeGroup] || [];
        saveState(); renderGroupSelect(); renderProfile(); renderSettings(); renderHistory(); renderHistoryView(); addDebugLog('Imported workspace backup'); showToast('Backup imported');
      });
    } catch { showToast('That backup file is not valid.'); }
  };
  reader.readAsText(file);
}
function resetDemoData() {
  showConfirmModal('Reset demo data?', 'This will replace all groups, history, and profile data with the demo state.', 'Reset demo', 'RESET DEMO DATA', () => {
    appState.groups = { 'No Group': starterHistory.map((item) => ({ ...item })) }; appState.profile = { name: 'User', role: 'Administrator' }; activeGroup = 'No Group'; history = appState.groups[activeGroup]; saveState(); renderGroupSelect(); renderProfile(); renderSettings(); renderHistory(); renderHistoryView(); addDebugLog('Reset demo data'); showToast('Demo data reset');
  });
}

function removeExpiredHistory() {
  const cutoff = Date.now() - HISTORY_MAX_AGE;
  const activeHistory = history.filter((item) => {
    const timestamp = new Date(item.createdAt).getTime();
    return Number.isNaN(timestamp) || timestamp >= cutoff;
  });
  if (activeHistory.length !== history.length) {
    history = activeHistory;
    saveState();
  }
}
removeExpiredHistory();

const reasonMap = { rdm:'RDM (Random Deathmatch)', 'random deathmatch':'RDM (Random Deathmatch)', exploiting:'exploiting', exploit:'exploiting', harassment:'harassment', spam:'spam', trolling:'trolling', 'fail rp':'FailRP', failrp:'FailRP', disrespect:'disrespectful behavior', 'safe chat':'using inappropriate language' };

function parsePrompt(raw) {
  const text = raw.trim().replace(/\s+/g, ' ');
  const actionMatch = text.match(/\b(verbal\s+warning|vw|w([1-3])|warn(?:ing)?|kick(?:ed)?|ban(?:ned)?|jail(?:ed)?|load(?:ed)?|mute|unmute|remind)\b/i);
  let action = 'warn';
  let level = 1;
  let player = '';
  let reasonInput = '';

  if (actionMatch) {
    const token = actionMatch[1].toLowerCase();
    action = token === 'vw' || token === 'verbal warning' ? 'verbal' : token.startsWith('w') ? 'warn' : token.replace(/ned$|ed$/g, '');
    if (token.startsWith('w') && token.length > 1) level = Number(token.slice(1));
    const before = text.slice(0, actionMatch.index).trim();
    const after = text.slice(actionMatch.index + actionMatch[0].length).trim();

    if (before) {
      player = before;
      reasonInput = after;
      if (action === 'warn') {
        const levelPrefix = reasonInput.match(/^([1-3])(?:\s+|$)/);
        if (levelPrefix) {
          level = Number(levelPrefix[1]);
          reasonInput = reasonInput.slice(levelPrefix[0].length).trim();
        }
      }
    } else {
      const oldFormat = after.match(/^(?:([1-3])\s+)?([^\s]+)(?:\s+(.+))?$/);
      if (oldFormat) {
        if (oldFormat[1]) level = Number(oldFormat[1]);
        player = oldFormat[2];
        reasonInput = oldFormat[3] || '';
      }
    }
  } else {
    const parts = text.split(' ');
    player = parts.shift() || 'the player';
    reasonInput = parts.join(' ');
  }

  const lowerReason = reasonInput.toLowerCase();
  const reasonKey = lowerReason.includes('random deathmatch') ? 'random deathmatch' : Object.keys(reasonMap).find((key) => lowerReason.includes(key));
  const reason = reasonKey ? reasonMap[reasonKey] : (reasonInput || 'a rule violation');
  return { raw:text, action, player:player || 'the player', reason, level };
}

function createMessage(details) {
  const name = details.player.charAt(0).toUpperCase() + details.player.slice(1);
  const reasonText = details.reason;
  switch (details.action) {
    case 'verbal': return `${name}, this is a verbal warning for ${reasonText}. Please correct this behavior before continuing. Further violations may result in a formal warning or further moderation action.`;
    case 'kick': return `${name}, you are being kicked for ${reasonText}. Do not return within 30 minutes or you may be banned.`;
    case 'ban': return `${name}, you are being banned for ${reasonText}. Do not attempt to evade this ban with an alternate account.`;
    case 'jail': return `${name}, you are being jailed for ${reasonText}. Please follow the server rules before returning.`;
    case 'load': return `${name}, you are about to be loaded for ${reasonText}. Please do not repeat this action again as you will be moderated.`;
    case 'mute': return `${name}, you are being muted for ${reasonText}. You may speak again when the moderation period ends. Please keep chat respectful.`;
    case 'unmute': return `${name}, your mute has been removed. Please keep chat respectful and follow the server rules going forward.`;
    case 'remind': return `${name}, this is a reminder to follow the server rules regarding ${reasonText}. Thank you for helping keep the server fair.`;
    default: return `${name}, you are being given warning ${details.level} for ${reasonText}. Please correct this behavior before continuing. Further violations may result in additional moderation action.`;
  }
}

function ordinal(value) {
  const number = Number(value);
  const suffix = number % 100 >= 11 && number % 100 <= 13 ? 'TH' : ({ 1:'ST', 2:'ND', 3:'RD' }[number % 10] || 'TH');
  return `${number}${suffix}`;
}
function actionLabel(details) { if (details.action === 'warn') return `WARNING · ${ordinal(details.level)} WARNING`; if (details.action === 'verbal') return 'VERBAL WARNING'; return details.action.toUpperCase(); }
function saveHistory(details) {
  removeExpiredHistory();
  const item = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, prompt: details.raw, action: details.action === 'warn' ? 'WARNING' : details.action === 'verbal' ? 'VERBAL WARNING' : details.action.toUpperCase(), time: 'Just now', createdAt: new Date().toISOString(), message: createMessage(details) };
  history = [item, ...history.filter((entry) => entry.prompt !== details.raw)].slice(0, 500);
  saveState();
  renderHistory();
  renderHistoryView();
}
function actionTone(action) {
  const normalized = String(action || '').toUpperCase();
  if (normalized === 'BAN') return 'ban';
  if (normalized === 'KICK') return 'kick';
  if (normalized === 'JAIL') return 'jail';
  if (normalized === 'MUTE' || normalized === 'UNMUTE') return 'mute';
  if (normalized.startsWith('WARNING') || normalized.startsWith('VERBAL WARNING') || normalized === 'REMIND') return 'warning';
  return 'load';
}
function iconForAction(action) {
  const tone = actionTone(action);
  return tone === 'ban' ? '⊘' : tone === 'kick' ? '↗' : tone === 'jail' ? '🔒' : tone === 'mute' ? '◌' : tone === 'warning' ? '!' : '▤';
}
function renderHistory() {
  renderTodayStats();
  if (!history.length) { historyList.innerHTML = '<div class="empty-history">No recent messages yet.</div>'; return; }
  historyList.innerHTML = history.slice(0, 4).map((item) => `<div class="history-item"><span class="history-icon action-${actionTone(item.action)}">${iconForAction(item.action)}</span><div class="history-copy"><strong>${escapeHtml(item.prompt)}</strong><small>${item.action} · Local template</small></div><span class="history-time">${item.time}</span></div>`).join('');
}
function dayKey(value) { const date = new Date(value); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function dayLabel(key) {
  const today = dayKey(new Date());
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  if (key === today) return 'Today';
  if (key === yesterday) return 'Yesterday';
  return new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(`${key}T12:00:00`));
}
function renderTodayStats() {
  const today = dayKey(new Date());
  const todayEntries = history.filter((item) => dayKey(item.createdAt) === today);
  todayWarnings.textContent = todayEntries.filter((item) => item.action === 'WARNING' || item.action === 'VERBAL WARNING').length;
  todayKicks.textContent = todayEntries.filter((item) => item.action === 'KICK').length;
  todayBans.textContent = todayEntries.filter((item) => item.action === 'BAN').length;
  todayJails.textContent = todayEntries.filter((item) => item.action === 'JAIL').length;
  todayMutes.textContent = todayEntries.filter((item) => item.action === 'MUTE').length;
  todayLoads.textContent = todayEntries.filter((item) => item.action === 'LOAD').length;
}
function renderHistoryView() {
  const keys = [...new Set(history.map((item) => dayKey(item.createdAt)))];
  const selected = historyDayFilter.value || 'all';
  const currentOptions = [...historyDayFilter.options].map((option) => option.value);
  keys.forEach((key) => { if (!currentOptions.includes(key)) historyDayFilter.add(new Option(dayLabel(key), key)); });
  [...historyDayFilter.options].forEach((option) => { if (option.value !== 'all' && !keys.includes(option.value)) option.remove(); });
  historyDayFilter.value = keys.includes(selected) || selected === 'all' ? selected : 'all';

  const searchTerm = (historySearch?.value || '').trim().toLowerCase();
  const entries = history.filter((item) => (historyDayFilter.value === 'all' || dayKey(item.createdAt) === historyDayFilter.value) && (!searchTerm || item.prompt.toLowerCase().includes(searchTerm)));
  historyTotal.textContent = `${entries.length} message${entries.length === 1 ? '' : 's'}`;
  if (!entries.length) {
    const completelyEmpty = history.length === 0 && !searchTerm && historyDayFilter.value === 'all';
    historyGroups.innerHTML = completelyEmpty
      ? '<div class="card empty-history-page history-empty-prompt"><div><span class="section-kicker">YOUR HISTORY</span><h2>No messages yet</h2><p>Generate a moderation message and it will appear here.</p><button class="small-action" id="empty-history-generator" type="button">Go to message generator</button></div></div>'
      : `<div class="card empty-history-page">${searchTerm ? 'No messages found for that username.' : 'No messages saved for this day yet.'}</div>`;
    return;
  }
  const groups = entries.reduce((result, item) => { const key = dayKey(item.createdAt); (result[key] ||= []).push(item); return result; }, {});
  historyGroups.innerHTML = Object.entries(groups).map(([key, items]) => `<section class="history-group"><div class="history-group-heading"><div><span class="section-kicker">${dayLabel(key).toUpperCase()}</span><h2>${items.length} message${items.length === 1 ? '' : 's'}</h2></div><span class="history-date">${key}</span></div>${items.map((item) => `<article class="history-full-item"><div class="history-full-top"><div><span class="history-icon action-${actionTone(item.action)}">${iconForAction(item.action)}</span><strong>${escapeHtml(item.prompt)}</strong></div><div class="history-item-actions"><span class="history-action action-${actionTone(item.action)}">${escapeHtml(item.action)}</span><button type="button" class="copy-history-button" data-copy-history="${item.id}" aria-label="Copy ${escapeHtml(item.prompt)}">Copy</button><button type="button" class="delete-history-button" data-delete-history="${item.id}" aria-label="Delete ${escapeHtml(item.prompt)}">Delete</button></div></div><p>${escapeHtml(item.message || createMessage(parsePrompt(item.prompt)))}</p><small>${new Date(item.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small></article>`).join('')}</section>`).join('');
}
function escapeHtml(value) { return value.replace(/[&<>'"]/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#039;', '"':'&quot;' }[char])); }
function generate() {
  const raw = promptInput.value.trim();
  if (!raw) { promptInput.focus(); showToast('Add a moderation note first.'); return; }

  const details = parsePrompt(raw);
  generatedMessage.textContent = createMessage(details);
  resultTitle.textContent = 'Your message is ready';
  resultAction.textContent = actionLabel(details);
  resultTime.textContent = 'JUST NOW';
  resultMessageBox.className = `message-box action-${actionTone(actionLabel(details))}`;
  generatedMessage.contentEditable = 'true';
  generatedMessage.classList.add('is-editable');
  copyButton.disabled = false;
  saveHistory(details);
  addDebugLog(`Generated ${details.action} for ${details.player}`);
  showToast('Message generated');
}
function showToast(message) { toast.textContent = message; toast.classList.add('show'); window.clearTimeout(showToast.timeout); showToast.timeout = window.setTimeout(() => toast.classList.remove('show'), 2200); }

promptInput.addEventListener('input', () => { charCount.textContent = `${promptInput.value.length} / 500`; if (!document.querySelector('#developer-panel').hidden) renderDeveloperPanel(); });
promptInput.addEventListener('keydown', (event) => { if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') generate(); });
document.querySelector('#generate').addEventListener('click', generate);
document.querySelectorAll('[data-prompt]').forEach((button) => button.addEventListener('click', () => { promptInput.value = button.dataset.prompt; promptInput.dispatchEvent(new Event('input')); promptInput.focus(); }));
copyButton.addEventListener('click', async () => { if (copyButton.disabled) return; try { await navigator.clipboard.writeText(generatedMessage.textContent.trim()); showToast('Message copied to clipboard'); } catch { showToast('Select and copy the message manually'); } });
function showConfirmModal(title, copy, confirmLabel, kicker, action) {
  pendingConfirmAction = action;
  clearHistoryKicker.textContent = kicker;
  document.querySelector('#clear-history-title').textContent = title;
  document.querySelector('#clear-history-copy').textContent = copy;
  confirmClearHistoryButton.textContent = confirmLabel;
  clearHistoryModal.hidden = false;
  cancelClearHistoryButton.focus();
}
function clearHistory() {
  if (!history.length) { showToast('There is no history to clear'); return; }
  showConfirmModal('Delete all history?', 'This removes every saved message from the current group. This action cannot be undone.', 'Delete history', 'CLEAR HISTORY', () => {
    history = [];
    saveState();
    renderHistory();
    renderHistoryView();
    addDebugLog(`Cleared history for ${activeGroup}`);
    showToast('History cleared');
  });
}
function hideClearHistoryModal() {
  clearHistoryModal.hidden = true;
  pendingConfirmAction = null;
}
function confirmClearHistory() {
  const action = pendingConfirmAction;
  pendingConfirmAction = null;
  hideClearHistoryModal();
  if (action) action();
}
function clearShiftHistory() {
  if (!shiftHistory.length) { showToast('There is no shift history to clear'); return; }
  showConfirmModal('Delete all shift history?', 'This removes every completed shift from your history. This action cannot be undone.', 'Delete shifts', 'CLEAR SHIFT HISTORY', () => {
    shiftHistory = [];
    saveShiftHistory();
    renderShiftHistory();
    addDebugLog('Cleared shift history');
    showToast('Shift history cleared');
  });
}
function showPrivacyModal() {
  privacyModal.hidden = false;
  closePrivacyButton.focus();
}
function hidePrivacyModal() {
  privacyModal.hidden = true;
}
document.querySelector('#clear-history').addEventListener('click', clearHistory);
document.querySelector('#clear-history-page').addEventListener('click', clearHistory);
document.querySelector('#clear-shift-history').addEventListener('click', clearShiftHistory);
historyDayFilter.addEventListener('change', renderHistoryView);
historySearch?.addEventListener('input', renderHistoryView);
groupSelect.addEventListener('change', () => { if (!isAuthenticated) { showToast('Sign in to switch groups'); return; } loadGroup(groupSelect.value); showToast(`${activeGroup} selected`); });
document.querySelector('#save-profile').addEventListener('click', saveProfile);
document.querySelector('#profile-name-input').addEventListener('input', (event) => {
  const name = event.target.value.trim();
  if (!name) return;
  appState.profile = { ...appState.profile, name };
  saveState();
  renderProfile();
});
document.querySelector('#rename-group').addEventListener('click', () => { if (!isAuthenticated) { showToast('Sign in to manage groups'); return; } renameGroup(); });
document.querySelector('#add-group').addEventListener('click', () => { if (!isAuthenticated) { showToast('Sign in to manage groups'); return; } addGroup(); });
document.querySelector('#new-group-input').addEventListener('keydown', (event) => { if (event.key === 'Enter') { if (!isAuthenticated) { showToast('Sign in to manage groups'); return; } addGroup(); } });
document.querySelector('#unlock-dev').addEventListener('click', unlockDeveloperPanel);
document.querySelector('#dev-passcode').addEventListener('keydown', (event) => { if (event.key === 'Enter') unlockDeveloperPanel(); });
document.querySelector('#export-data').addEventListener('click', exportData);
document.querySelector('#import-data').addEventListener('click', () => document.querySelector('#import-file').click());
document.querySelector('#import-file').addEventListener('change', (event) => { importData(event.target.files[0]); event.target.value = ''; });
document.querySelector('#reset-demo').addEventListener('click', resetDemoData);
function openAccountOrSignIn() { const target = isAuthenticated ? 'account' : 'signin'; switchView(target); window.history.replaceState(null, '', `#${target}`); }
document.querySelector('#profile-link').addEventListener('click', (event) => { if (event.target.closest('#workspace-button')) return; openAccountOrSignIn(); });
document.querySelector('#profile-link').addEventListener('keydown', (event) => { if (event.target.closest('#workspace-button')) return; if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openAccountOrSignIn(); } });
document.querySelector('#top-avatar').addEventListener('click', openAccountOrSignIn);
document.querySelector('#top-avatar').addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openAccountOrSignIn(); } });
authSignInButton.addEventListener('click', signInFromTab);
authSignUpButton.addEventListener('click', signUpWithEmail);
authResetButton.addEventListener('click', resetPassword);
authSignOutButton.addEventListener('click', signOutEmail);
accountModalSignIn.addEventListener('click', () => { hideAccountExistsModal(); authSignInButton.focus(); authMessage.textContent = 'Enter your password, then choose Sign in.'; });
accountModalTryAgain.addEventListener('click', () => { forgetAccountEmail(authEmail.value.trim().toLowerCase()); authSignUpButton.dataset.suppressed = 'false'; authSignUpButton.hidden = false; const homeCreateAccount = document.querySelector('#create-account'); if (homeCreateAccount) { homeCreateAccount.dataset.suppressed = 'false'; homeCreateAccount.hidden = false; } hideAccountExistsModal(); authMessage.textContent = 'Try Create account again for this test email.'; authSignUpButton.focus(); });
accountModalClose.addEventListener('click', hideAccountExistsModal);
rateLimitClose.addEventListener('click', hideRateLimitModal);
firstStartClose.addEventListener('click', () => { firstStartModal.hidden = true; });
confirmClearHistoryButton.addEventListener('click', confirmClearHistory);
cancelClearHistoryButton.addEventListener('click', hideClearHistoryModal);
privacyLink.addEventListener('click', (event) => { event.preventDefault(); showPrivacyModal(); });
closePrivacyButton.addEventListener('click', hidePrivacyModal);
firstStartSettings.addEventListener('click', () => { firstStartModal.hidden = true; const target = isAuthenticated ? 'account' : 'signin'; switchView(target); window.history.replaceState(null, '', `#${target}`); });
accountExistsModal.addEventListener('click', (event) => { if (event.target === accountExistsModal) hideAccountExistsModal(); });
rateLimitModal.addEventListener('click', (event) => { if (event.target === rateLimitModal) hideRateLimitModal(); });
firstStartModal.addEventListener('click', (event) => { if (event.target === firstStartModal) firstStartModal.hidden = true; });
clearHistoryModal.addEventListener('click', (event) => { if (event.target === clearHistoryModal) hideClearHistoryModal(); });
privacyModal.addEventListener('click', (event) => { if (event.target === privacyModal) hidePrivacyModal(); });
document.addEventListener('keydown', (event) => { if (event.key !== 'Escape') return; if (!accountExistsModal.hidden) hideAccountExistsModal(); if (!rateLimitModal.hidden) hideRateLimitModal(); if (!firstStartModal.hidden) firstStartModal.hidden = true; if (!clearHistoryModal.hidden) hideClearHistoryModal(); if (!privacyModal.hidden) hidePrivacyModal(); });
startShiftButton.addEventListener('click', startShift);
startBreakButton.addEventListener('click', startBreak);
stopBreakButton.addEventListener('click', stopBreak);
stopShiftButton.addEventListener('click', stopShift);
shiftHistoryList.addEventListener('click', (event) => {
  const deleteButton = event.target.closest('[data-delete-shift]');
  if (!deleteButton) return;
  showConfirmModal('Delete this shift?', 'This completed shift will be removed from your shift history.', 'Delete shift', 'DELETE SHIFT', () => {
    shiftHistory = shiftHistory.filter((item) => item.id !== deleteButton.dataset.deleteShift);
    saveShiftHistory();
    renderShiftHistory();
    showToast('Shift deleted');
  });
});
function applyTheme(theme) { document.documentElement.dataset.theme = theme; themeToggle.querySelector('.theme-symbol').textContent = theme === 'light' ? '☾' : '☼'; themeToggle.querySelector('.theme-label').textContent = theme === 'light' ? 'Dark' : 'Light'; themeToggle.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false'); themeToggle.setAttribute('aria-label', theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'); }
function applyFontSize(size) { const nextSize = ['small', 'medium', 'large'].includes(size) ? size : 'medium'; document.documentElement.dataset.fontSize = nextSize; fontSizeSelect.value = nextSize; localStorage.setItem('modlogs-font-size', nextSize); }
themeToggle.addEventListener('click', () => { const nextTheme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; localStorage.setItem('modforge-theme', nextTheme); applyTheme(nextTheme); if (!document.querySelector('#developer-panel').hidden) renderDeveloperPanel(); addDebugLog(`Theme changed to ${nextTheme}`); showToast(`${nextTheme === 'light' ? 'Light' : 'Dark'} mode enabled`); });
fontSizeSelect.addEventListener('change', () => { applyFontSize(fontSizeSelect.value); showToast(`${fontSizeSelect.options[fontSizeSelect.selectedIndex].text} text enabled`); });
document.querySelector('#workspace-button').addEventListener('click', (event) => { if (event.target.closest('#group-select')) return; openAccountOrSignIn(); });
document.querySelector('#workspace-button').addEventListener('keydown', (event) => { if ((event.key === 'Enter' || event.key === ' ') && !event.target.closest('#group-select')) { event.preventDefault(); openAccountOrSignIn(); } });
document.querySelector('#start-modforge').addEventListener('click', () => { const firstStart = localStorage.getItem('modlogs-start-help-shown') !== 'true'; saveState(); localStorage.setItem('modforge-onboarded', 'true'); localStorage.setItem('modlogs-start-help-shown', 'true'); switchView('generator'); window.history.replaceState(null, '', '#generator'); addDebugLog('Started ModLogs'); showToast('Welcome to ModLogs'); if (firstStart) { firstStartModal.hidden = false; firstStartClose.focus(); } });
document.querySelector('#create-account').addEventListener('click', () => { switchView('signin'); window.history.replaceState(null, '', '#signin'); window.setTimeout(() => authEmail.focus(), 0); showToast('Open account access'); });
document.querySelector('#group-list').addEventListener('click', (event) => {
  if (!isAuthenticated) { showToast('Sign in to manage groups'); return; }
  const deleteButton = event.target.closest('[data-delete-group]');
  if (!deleteButton || deleteButton.disabled) return;
  const name = deleteButton.dataset.deleteGroup;
  showConfirmModal(`Delete ${name}?`, `This will delete the group and all of its saved message history.`, 'Delete group', 'DELETE GROUP', () => {
    delete appState.groups[name];
    if (activeGroup === name) { activeGroup = Object.keys(appState.groups)[0]; history = appState.groups[activeGroup] || []; }
    saveState(); renderGroupSelect(); renderProfile(); renderSettings(); renderHistory(); renderHistoryView(); addDebugLog(`Deleted group ${name}`); showToast(`${name} deleted`);
  });
});
historyGroups.addEventListener('click', (event) => {
  const generatorButton = event.target.closest('#empty-history-generator');
  if (generatorButton) {
    switchView('generator');
    window.history.replaceState(null, '', '#generator');
    promptInput.focus();
    return;
  }
  const copyButton = event.target.closest('[data-copy-history]');
  if (copyButton) {
    const item = history.find((entry) => entry.id === copyButton.dataset.copyHistory);
    if (!item) return;
    navigator.clipboard.writeText(item.message || createMessage(parsePrompt(item.prompt)))
      .then(() => showToast('Past message copied'))
      .catch(() => showToast('Select and copy the message manually'));
    return;
  }
  const deleteButton = event.target.closest('[data-delete-history]');
  if (!deleteButton) return;
  history = history.filter((item) => item.id !== deleteButton.dataset.deleteHistory);
  saveState();
  renderHistory();
  renderHistoryView();
  showToast('Message deleted');
});
function switchView(view) {
  const requestedView = ['home', 'generator', 'history', 'settings', 'account', 'signin'].includes(view) ? view : 'generator';
  const currentView = requestedView === 'account' && !isAuthenticated ? 'signin' : requestedView;
  activeView = currentView;
  document.querySelector('#home-view').hidden = currentView !== 'home';
  document.querySelector('#generator-view').hidden = currentView !== 'generator';
  document.querySelector('#history-view').hidden = currentView !== 'history';
  document.querySelector('#settings-view').hidden = currentView !== 'settings';
  document.querySelector('#account-view').hidden = currentView !== 'account';
  document.querySelector('#signin-view').hidden = currentView !== 'signin';
  document.querySelectorAll('[data-view]').forEach((item) => item.classList.toggle('active', item.dataset.view === currentView));
  if (currentView === 'history') renderHistoryView();
  if (currentView === 'settings' || currentView === 'account') renderSettings();
}
document.querySelectorAll('[data-view]').forEach((item) => item.addEventListener('click', (event) => { event.preventDefault(); const target = item.dataset.view === 'account' && !isAuthenticated ? 'signin' : item.dataset.view; switchView(target); window.history.replaceState(null, '', `#${target}`); }));
window.addEventListener('hashchange', () => switchView(window.location.hash.slice(1)));
charCount.textContent = `${promptInput.value.length} / 500`;
resultTitle.textContent = 'Waiting for your command';
generatedMessage.textContent = 'Your generated message will appear here.';
generatedMessage.contentEditable = 'false';
generatedMessage.classList.remove('is-editable');
copyButton.disabled = true;
resultAction.textContent = 'WAITING FOR INPUT';
resultTime.textContent = 'READY';
renderGroupSelect();
renderProfile();
renderHistory();
renderShiftHistory();
const savedView = window.location.hash.slice(1);
const hasExistingWorkspace = Boolean(savedState || legacyHistory);
const isFirstVisit = !hasExistingWorkspace && localStorage.getItem('modforge-onboarded') !== 'true';
const initialView = isFirstVisit && !['history', 'settings', 'account', 'signin'].includes(savedView) ? 'home' : (['generator', 'history', 'settings', 'account', 'signin', 'home'].includes(savedView) ? savedView : 'generator');
applyTheme(localStorage.getItem('modforge-theme') || 'dark');
applyFontSize(localStorage.getItem('modlogs-font-size') || 'medium');
document.querySelector('.footer span').textContent = `MODLOGS v${APP_VERSION}`;
document.querySelector('.developer-grid > div:first-child strong').textContent = `ModLogs v${APP_VERSION}`;
document.querySelector('#create-account').textContent = 'Create account or sign in';
const homeEyebrow = document.querySelector('.home-hero .eyebrow');
if (homeEyebrow) homeEyebrow.textContent = '- ModLogs -';
document.querySelector('#account-view .history-page-heading p').textContent = 'Manage your ModLogs account and profile settings.';
document.querySelector('.account-card .settings-help').textContent = 'Use your email and password for your ModLogs account.';
accountCardTitle.textContent = 'Sign in or create an account';
const developerAccountLink = document.querySelector('.developer-link');
if (developerAccountLink) { developerAccountLink.textContent = 'Open account manager ↗'; if (developerAccountLink.previousElementSibling) developerAccountLink.previousElementSibling.textContent = 'Open the account manager, find the test email, then choose Delete user.'; }
document.querySelector('#first-start-copy').textContent = 'Change your profile name and add or rename groups in Account. Your histories stay separate for each group.';
document.querySelector('#first-start-settings').textContent = 'Open Account';
switchView(initialView);
renderShiftTracker();
shiftTimer = window.setInterval(updateShiftTimer, 1000);
initializeEmailAuth();
