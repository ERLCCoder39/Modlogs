const APP_VERSION = '2.3';
const promptInput = document.querySelector('#prompt');
const generatedMessage = document.querySelector('#generated-message');
const resultAction = document.querySelector('#result-action');
const resultTime = document.querySelector('#result-time');
const charCount = document.querySelector('#char-count');
const commandSuggestionsMenu = document.querySelector('#command-suggestions');
const promptHighlight = document.querySelector('#prompt-highlight');
const commandFeedback = document.querySelector('#command-feedback');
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
const messageLimit = document.querySelector('#message-limit');
const helpfulHintsToggle = document.querySelector('#helpful-hints-toggle');
const helpfulHintNote = document.querySelector('#helpful-hint-note');
const helpfulHintNotes = document.querySelectorAll('[data-helpful-hint]');
const HISTORY_MAX_AGE = 30 * 24 * 60 * 60 * 1000;
const ROBLOX_CHAT_LIMIT = 200;
const GENERATED_MESSAGE_LIMIT = 195;
const groupSelect = document.querySelector('#group-select');
const workspaceAvatar = document.querySelector('#workspace-avatar');
const profileNameLabel = document.querySelector('#profile-name-label');
const userAvatar = document.querySelector('#user-avatar');
const topAvatar = document.querySelector('#top-avatar');
const themeToggle = document.querySelector('#theme-toggle');
const fontSizeSelect = document.querySelector('#font-size-select');
const DEV_PASSCODE_HASH = 2322038802;
const DEVELOPER_EMAIL = 'jason.w36554@gmail.com';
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
let suggestionState = { items: [], activeIndex: -1, tokenStart: 0, caret: 0, kind: '' };
let customFeedbackTimer;
if (shiftTracker && sidebarShiftSlot) sidebarShiftSlot.append(shiftTracker);
let activeView = 'generator';
let activeConfigTab = 'punishments';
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
const togglePassword = document.querySelector('#toggle-password');
const authSignInButton = document.querySelector('#auth-sign-in');
const authSignUpButton = document.querySelector('#auth-sign-up');
const authSignOutButton = document.querySelector('#auth-sign-out');
const authMessage = document.querySelector('#auth-message');
const authUser = document.querySelector('#auth-user');
const signinNavItem = document.querySelector('[data-view="signin"]');
const groupsNavItem = document.querySelector('[data-view="groups"]');
const accountNavItem = document.querySelector('[data-view="account"]');
const settingsNavItem = document.querySelector('.settings-button');
const accountCardTitle = document.querySelector('.account-card h2');
const groupsActiveName = document.querySelector('#groups-active-name');
const groupsActiveSelect = document.querySelector('#groups-active-select');
const rulesGroupName = document.querySelector('#rules-group-name');
const ranksGroupName = document.querySelector('#ranks-group-name');
const groupRulesInput = document.querySelector('#group-rules-input');
const groupRanksInput = document.querySelector('#group-ranks-input');
const rulesSearch = document.querySelector('#rules-search');
const ranksSearch = document.querySelector('#ranks-search');
const rulesSearchStatus = document.querySelector('#rules-search-status');
const ranksSearchStatus = document.querySelector('#ranks-search-status');
const groupConfigCurrent = document.querySelector('#group-config-current');
const punishmentConfigList = document.querySelector('#punishment-config-list');
const violationConfigList = document.querySelector('#violation-config-list');
const templateConfigList = document.querySelector('#template-config-list');
const addPunishmentDefinitionButton = document.querySelector('#add-punishment-definition');
const addViolationDefinitionButton = document.querySelector('#add-violation-definition');
const addTemplateDefinitionButton = document.querySelector('#add-template-definition');
const groupConfigTabs = [...document.querySelectorAll('[data-config-tab]')];
const groupConfigPanels = [...document.querySelectorAll('[data-config-panel]')];
accountNavItem.hidden = true;
groupsNavItem.hidden = true;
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
let commandConfigFactory = null;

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
function isExistingAccountError(error) {
  const text = `${error?.code || ''} ${error?.message || ''}`.toLowerCase();
  return /already registered|already exists|user already|email.*already|email_address_exists|user_already_exists/.test(text);
}

function workspaceSnapshot() {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    activeGroup,
    profile: { name: appState.profile.name || 'User', helpfulHints: appState.profile.helpfulHints !== false },
    groups: Object.fromEntries(Object.entries(appState.groups).map(([name, entries]) => [name, Array.isArray(entries) ? entries.slice(0, 500) : []])),
    groupDetails: Object.fromEntries(Object.keys(appState.groups).map((name) => [name, { ...ensureGroupDetails(name) }])),
    shiftHistory: Array.isArray(shiftHistory) ? shiftHistory.slice(0, 100) : [],
    shiftState: { ...shiftState }
  };
}

function scheduleWorkspaceSync() {
  if (!isAuthenticated || !supabaseClient || remoteWorkspaceApplying) return;
  window.clearTimeout(remoteWorkspaceSyncTimer);
  remoteWorkspaceSyncTimer = window.setTimeout(() => { syncWorkspaceToAccount(); }, 700);
}

function flushWorkspaceSync() {
  if (!isAuthenticated || !supabaseClient || remoteWorkspaceApplying) return;
  window.clearTimeout(remoteWorkspaceSyncTimer);
  return syncWorkspaceToAccount();
}

async function syncWorkspaceToAccount() {
  if (!isAuthenticated || !supabaseClient || remoteWorkspaceApplying) return;
  const { error } = await supabaseClient.auth.updateUser({ data: { modlogsWorkspace: workspaceSnapshot() } });
  if (error) addDebugLog(`Account workspace sync failed: ${error.message}`);
  return !error;
}

function normalizedRemoteWorkspace(value) {
  if (!value || typeof value !== 'object' || !value.groups || typeof value.groups !== 'object') return null;
  const groups = Object.fromEntries(Object.entries(value.groups).filter(([name, entries]) => typeof name === 'string' && name.trim() && Array.isArray(entries)).map(([name, entries]) => [name, entries.slice(0, 500)]));
  if (!Object.keys(groups).length) return null;
  const profileName = typeof value.profile?.name === 'string' && value.profile.name.trim() ? value.profile.name.trim() : 'User';
  const groupDetails = Object.fromEntries(Object.entries(value.groupDetails || {}).filter(([name, details]) => groups[name] && details && typeof details === 'object').map(([name, details]) => ({ name, details })).map(({ name, details }) => [name, { rules: typeof details.rules === 'string' ? details.rules : '', ranks: typeof details.ranks === 'string' ? details.ranks : '', artwork: details.artwork, accentColor: details.accentColor, lineColor: details.lineColor, backgroundColor: details.backgroundColor, cardColor: details.cardColor, primaryTextColor: details.primaryTextColor, secondaryTextColor: details.secondaryTextColor, inputTextColor: details.inputTextColor, buttonTextColor: details.buttonTextColor, autoContrast: details.autoContrast, appearance: details.appearance && typeof details.appearance === 'object' ? details.appearance : null, commands: details.commands || null, shiftHistory: Array.isArray(details.shiftHistory) ? details.shiftHistory.slice(0, 100) : [], shiftState: details.shiftState && typeof details.shiftState === 'object' ? details.shiftState : null }]));
  return { groups, groupDetails, activeGroup: groups[value.activeGroup] ? value.activeGroup : Object.keys(groups)[0], profile: { name: profileName, helpfulHints: value.profile?.helpfulHints !== false }, shiftHistory: Array.isArray(value.shiftHistory) ? value.shiftHistory.slice(0, 100) : null, shiftState: value.shiftState && typeof value.shiftState === 'object' ? value.shiftState : null };
}

async function loadWorkspaceFromAccount(session) {
  const remote = normalizedRemoteWorkspace(session?.user?.user_metadata?.modlogsWorkspace);
  remoteWorkspaceUserId = session?.user?.id || '';
  if (!remote) {
    renderGroupArtwork();
    scheduleWorkspaceSync();
    return;
  }
  remoteWorkspaceApplying = true;
  try {
    appState.groups = remote.groups;
    appState.groupDetails = remote.groupDetails || {};
    normalizeGroupDetails();
    appState.activeGroup = remote.activeGroup;
    appState.profile = { ...appState.profile, ...remote.profile };
    activeGroup = remote.activeGroup;
    history = appState.groups[activeGroup] || [];
    const activeDetails = ensureGroupDetails(activeGroup);
    if (!activeDetails.shiftHistory.length && remote.shiftHistory) activeDetails.shiftHistory = remote.shiftHistory;
    if (!activeDetails.shiftState && remote.shiftState && ['idle', 'working', 'break', 'finished'].includes(remote.shiftState.status)) activeDetails.shiftState = remote.shiftState;
    activateGroupData(activeGroup);
    saveState();
    saveShiftHistory();
    renderGroupSelect();
    renderProfile();
    renderSettings();
    renderGroupsView();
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
  const signedInEmail = session?.user?.email?.trim().toLowerCase() || '';
  const isDeveloperAccount = Boolean(session && signedInEmail === DEVELOPER_EMAIL);
  document.documentElement.dataset.authenticated = session ? 'true' : 'false';
  document.documentElement.dataset.developer = isDeveloperAccount ? 'true' : 'false';
  const developerAccessCard = document.querySelector('.developer-access-card');
  if (developerAccessCard) developerAccessCard.hidden = !isDeveloperAccount;
  if (session && profileBeforeAuth.name !== 'User' && appState.profile.name === 'User') {
    appState.profile = { ...appState.profile, name: profileBeforeAuth.name };
    saveState();
    renderProfile();
    renderSettings();
  }
  if (!session) {
    remoteWorkspaceUserId = '';
    resetToLoggedOutDefaults();
    accountNavItem.hidden = true;
    if (['account', 'groups'].includes(activeView)) {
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
  groupsNavItem.hidden = !session;
  accountNavItem.hidden = !session;
  if (session) accountNavItem.removeAttribute('hidden');
  else accountNavItem.setAttribute('hidden', '');
  groupSelect.disabled = !session;
  authSignOutButton.hidden = !session;
  authUser.hidden = !session;
  authUser.textContent = session?.user?.email || '';
  authMessage.textContent = session ? 'Signed in.' : '';
  authMessage.className = `auth-message${session ? ' success' : ''}`;
  accountCardTitle.textContent = session ? 'Account connected' : 'Sign in or create an account';
  if (session && ['#account', '#groups'].includes(window.location.hash) && activeView === 'signin') {
    switchView(window.location.hash.slice(1));
  }
  const homeCreateAccount = document.querySelector('#create-account');
  const homeActions = document.querySelector('.home-actions');
  if (homeCreateAccount) homeCreateAccount.hidden = Boolean(session) || homeCreateAccount.dataset.suppressed === 'true';
  if (homeActions) homeActions.classList.toggle('account-hidden', Boolean(session));
  if (settingsNavItem) settingsNavItem.hidden = false;
  if (activeView === 'settings' && !document.querySelector('#developer-panel').hidden) void renderBugReports();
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
  // Updating the account metadata is also an auth event. Do not reload the
  // workspace for USER_UPDATED, because that can replace a field while the
  // user is typing with the previous remote snapshot.
  supabaseClient.auth.onAuthStateChange((event, session) => {
    updateAuthUI(session);
    if (session && event === 'SIGNED_IN') void loadWorkspaceFromAccount(session);
  });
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
  const { data, error } = await supabaseClient.auth.signUp({ email, password: authPassword.value });
  if (error && isExistingAccountError(error)) { showAccountExistsModal(); authMessage.textContent = 'This email already has an account. Try signing in.'; return; }
  if (!error && data.user?.identities && data.user.identities.length === 0) { rememberAccountEmail(email); showAccountExistsModal(); authMessage.textContent = 'This email already has an account. Try signing in.'; return; }
  if (!error) rememberAccountEmail(email);
  if (!error && data.session) {
    updateAuthUI(data.session);
    await loadWorkspaceFromAccount(data.session);
    authMessage.textContent = 'Account created and signed in.';
  } else {
    authMessage.textContent = error ? error.message : 'Account created. You can now sign in.';
  }
  authMessage.className = `auth-message${error ? '' : ' success'}`;
}
async function signOutEmail() {
  if (!supabaseClient) return;
  // Flush the debounced workspace save before ending the session so the latest
  // group templates and command configuration cannot be lost on sign-out.
  window.clearTimeout(remoteWorkspaceSyncTimer);
  await syncWorkspaceToAccount();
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
appState.profile.helpfulHints = appState.profile.helpfulHints !== false;
appState.groupDetails ||= {};
if (!Object.keys(appState.groups).length) appState.groups['No Group'] = [];
function ensureGroupDetails(name) {
  appState.groupDetails ||= {};
  const existing = appState.groupDetails[name];
  const source = existing && typeof existing === 'object' ? existing : {};
  appState.groupDetails[name] = {
    artwork: source.artwork && typeof source.artwork === 'object' ? source.artwork : {},
    accentColor: /^#[0-9a-f]{6}$/i.test(source.accentColor) ? source.accentColor : '#34D399',
    lineColor: /^#[0-9a-f]{6}$/i.test(source.lineColor) ? source.lineColor : '#3B7058',
    backgroundColor: /^#[0-9a-f]{6}$/i.test(source.backgroundColor) ? source.backgroundColor : '',
    cardColor: /^#[0-9a-f]{6}$/i.test(source.cardColor) ? source.cardColor : '',
    primaryTextColor: /^#[0-9a-f]{6}$/i.test(source.primaryTextColor) ? source.primaryTextColor : '',
    secondaryTextColor: /^#[0-9a-f]{6}$/i.test(source.secondaryTextColor) ? source.secondaryTextColor : '',
    inputTextColor: /^#[0-9a-f]{6}$/i.test(source.inputTextColor) ? source.inputTextColor : '',
    buttonTextColor: /^#[0-9a-f]{6}$/i.test(source.buttonTextColor) ? source.buttonTextColor : '',
    autoContrast: source.autoContrast !== false,
    appearance: source.appearance && typeof source.appearance === 'object' ? source.appearance : null,
    rules:typeof source.rules === 'string' ? source.rules : '',
    ranks:typeof source.ranks === 'string' ? source.ranks : '',
    commands: commandConfigFactory ? normalizeCommandConfig(source.commands) : (source.commands || null),
    shiftHistory: Array.isArray(source.shiftHistory) ? source.shiftHistory.slice(0, 100) : [],
    shiftState: source.shiftState && typeof source.shiftState === 'object' ? source.shiftState : null
  };
  return appState.groupDetails[name];
}
function normalizeGroupDetails() {
  appState.groupDetails ||= {};
  Object.keys(appState.groups).forEach((name) => ensureGroupDetails(name));
  Object.keys(appState.groupDetails).forEach((name) => { if (!appState.groups[name]) delete appState.groupDetails[name]; });
}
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
normalizeGroupDetails();
let profileBeforeAuth = { ...appState.profile };
appState.profile = { ...appState.profile, name: 'User' };
let activeGroup = appState.groups[appState.activeGroup] ? appState.activeGroup : Object.keys(appState.groups)[0];
let history = appState.groups[activeGroup] || [];
function saveState() {
  appState.activeGroup = activeGroup;
  appState.groups[activeGroup] = history;
  const details = ensureGroupDetails(activeGroup);
  details.shiftHistory = Array.isArray(shiftHistory) ? shiftHistory.slice(0, 100) : [];
  details.shiftState = { ...shiftState };
  normalizeGroupDetails();
  localStorage.setItem('modforge-state', JSON.stringify(appState));
  scheduleWorkspaceSync();
}
function resetToLoggedOutDefaults() {
  appState.groups = { 'No Group': [] };
  appState.groupDetails = { 'No Group': { rules:'', ranks:'' } };
  appState.profile = { name: 'User', role: 'Administrator' };
  appState.activeGroup = 'No Group';
  activeGroup = 'No Group';
  history = [];
  profileBeforeAuth = { ...appState.profile };
  localStorage.removeItem('modforge-theme');
  localStorage.removeItem('modlogs-font-size');
  shiftState = { status: 'idle', activeMs: 0, lastResumedAt: null };
  shiftHistory = [];
  saveShiftState();
  saveShiftHistory();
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
function renderGeneratorGreeting() {
  const title = document.querySelector('#generator-view .page-heading h1');
  const subtitle = document.querySelector('#generator-view .page-heading p');
  if (!title || !subtitle) return;
  const hour = new Date().getHours();
  const greeting = hour >= 4 && hour < 11 ? 'Good morning' : hour >= 11 && hour < 18 ? 'Good afternoon' : 'Good evening';
  const name = isAuthenticated ? String(appState.profile.name || '').trim() : '';
  title.textContent = `${greeting}${name && name !== 'User' ? `, ${name}` : ''}.`;
  subtitle.textContent = 'Ready to start your shift.';
}
function renderProfile() { const initials = profileInitials(appState.profile.name); profileNameLabel.textContent = appState.profile.name; if (userAvatar) userAvatar.textContent = initials; topAvatar.textContent = initials; if (workspaceAvatar) workspaceAvatar.textContent = activeGroup.charAt(0).toUpperCase(); renderGeneratorGreeting(); }
window.setInterval(renderGeneratorGreeting, 60000);
window.addEventListener('focus', renderGeneratorGreeting);
function renderGroupSelect() {
  renderGroupArtwork();
  const names = Object.keys(appState.groups);
  groupSelect.replaceChildren(...names.map((name) => new Option(name, name)));
  groupSelect.value = activeGroup;
  if (groupsActiveSelect) {
    groupsActiveSelect.replaceChildren(...names.map((name) => new Option(name, name)));
    groupsActiveSelect.value = activeGroup;
  }
}
function activateGroupData(name, useLegacy = false) {
  const details = ensureGroupDetails(name);
  if (useLegacy && !details.shiftHistory.length && shiftHistory.length) details.shiftHistory = shiftHistory.slice(0, 100);
  if (useLegacy && !details.shiftState && shiftState.status !== 'idle') details.shiftState = { ...shiftState };
  shiftHistory = details.shiftHistory.slice(0, 100);
  shiftState = details.shiftState && ['idle', 'working', 'break', 'finished'].includes(details.shiftState.status) ? { ...details.shiftState } : { status:'idle', activeMs:0, lastResumedAt:null };
}
function loadGroup(name) { saveState(); activeGroup = name; history = appState.groups[activeGroup] || []; activateGroupData(activeGroup); history = history.map((item, index) => ({ ...item, createdAt: item.createdAt || new Date().toISOString(), id: item.id || `${item.createdAt || Date.now()}-${index}` })); removeExpiredHistory(); saveState(); renderGroupSelect(); renderProfile(); renderHistory(); renderHistoryView(); renderGroupsView(); renderShiftHistory(); renderShiftTracker(); updateCommandAssist(false); addDebugLog(`Switched to group ${name}`); }
history = history.map((item, index) => ({ ...item, createdAt: item.createdAt || new Date().toISOString(), id: item.id || `${item.createdAt || Date.now()}-${index}` }));
function renderGroupsList() {
  const groupList = document.querySelector('#group-list');
  groupList.innerHTML = Object.entries(appState.groups).map(([name, entries]) => `<div class="group-row"><div><strong>${escapeHtml(name)}</strong><small>${entries.length} saved message${entries.length === 1 ? '' : 's'}</small></div><div>${name === activeGroup ? '<span class="active-group-label">Active</span>' : ''}<button type="button" class="delete-group-button" data-delete-group="${escapeHtml(name)}" ${Object.keys(appState.groups).length === 1 ? 'disabled' : ''}>Delete</button></div></div>`).join('');
}
function renderGroupsView() {
  const details = ensureGroupDetails(activeGroup);
  const rulesWithoutGeneratedViolations = String(details.rules || '').replace(/\n?Configured violations:\n[\s\S]*?\nEnd configured violations\./, '').trim();
  if (rulesWithoutGeneratedViolations !== details.rules) {
    details.rules = rulesWithoutGeneratedViolations;
    saveState();
  }
  if (groupsActiveName) groupsActiveName.textContent = activeGroup;
  if (groupsActiveSelect) groupsActiveSelect.value = activeGroup;
  document.querySelector('#group-name-input').value = activeGroup;
  rulesGroupName.textContent = activeGroup;
  ranksGroupName.textContent = activeGroup;
  groupRulesInput.placeholder = helpfulHintsEnabled() ? 'Helpful hint: Add your group rules here so they are easy to check.' : 'Type or paste your group rules here...';
  groupRanksInput.placeholder = helpfulHintsEnabled() ? 'Helpful hint: Add ranks here so your team can check them quickly.' : 'Type or paste your group ranks here...';
  if (document.activeElement !== groupRulesInput) groupRulesInput.value = details.rules;
  if (document.activeElement !== groupRanksInput) groupRanksInput.value = details.ranks;
  rulesSearch.value = '';
  ranksSearch.value = '';
  rulesSearchStatus.textContent = 'Search within this group’s rules.';
  ranksSearchStatus.textContent = 'Search within this group’s ranks.';
  renderGroupsList();
  renderGroupConfiguration();
}
function setGroupConfigTab(tab) {
  if (!['punishments', 'violations', 'templates'].includes(tab)) return;
  activeConfigTab = tab;
  groupConfigTabs.forEach((button) => {
    const selected = button.dataset.configTab === tab;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-selected', selected ? 'true' : 'false');
  });
  groupConfigPanels.forEach((panel) => { panel.hidden = panel.dataset.configPanel !== tab; });
}
function renderGroupConfiguration() {
  const config = getActiveCommandConfig();
  groupConfigCurrent.textContent = activeGroup;
  setGroupConfigTab(activeConfigTab);
  punishmentConfigList.innerHTML = config.punishments.map((item, index) => `<div class="config-row" data-config-kind="punishments" data-config-index="${index}"><div class="config-row-fields"><label>Code<input data-config-field="code" value="${escapeHtml(item.code)}" /></label><label>Label<input data-config-field="label" value="${escapeHtml(item.label)}" /></label><label>Action<input data-config-field="action" value="${escapeHtml(item.action)}" placeholder="warn, kick..." /></label><label>Level<input data-config-field="level" type="number" min="1" max="99" value="${item.level || 1}" /></label><label class="config-wide-field">Aliases<input data-config-field="aliases" value="${escapeHtml(item.aliases.join(', '))}" placeholder="optional aliases" /></label></div><button class="config-remove" data-remove-config type="button" aria-label="Remove ${escapeHtml(item.code)}">Remove</button></div>`).join('') || '<p class="config-empty">No punishment codes yet. Add one to enable it in autocomplete.</p>';
  violationConfigList.innerHTML = config.violations.map((item, index) => `<div class="config-row" data-config-kind="violations" data-config-index="${index}"><div class="config-row-fields"><label>Code<input data-config-field="code" value="${escapeHtml(item.code)}" /></label><label>Label<input data-config-field="label" value="${escapeHtml(item.label)}" /></label><label class="config-wide-field">Aliases<input data-config-field="aliases" value="${escapeHtml(item.aliases.join(', '))}" placeholder="optional aliases" /></label></div><button class="config-remove" data-remove-config type="button" aria-label="Remove ${escapeHtml(item.code)}">Remove</button></div>`).join('') || '<p class="config-empty">No violations yet. Add one to enable it in autocomplete.</p>';
  templateConfigList.innerHTML = Object.entries(config.templates).map(([action, body], index) => `<div class="config-row template-config-row" data-config-kind="templates" data-config-action="${escapeHtml(action)}" data-config-index="${index}"><div class="config-row-fields"><label>Action key<input data-config-field="action" value="${escapeHtml(action)}" placeholder="warn, kick..." /></label><label class="config-template-body">Message template<textarea data-config-field="body" rows="3">${escapeHtml(body)}</textarea></label></div><button class="config-remove" data-remove-config type="button" aria-label="Remove ${escapeHtml(action)} template">Remove</button></div>`).join('') || '<p class="config-empty">No custom templates. Default templates will be used.</p>';
}
function handleGroupConfigurationInput(event) {
  const field = event.target.closest('[data-config-field]');
  const row = event.target.closest('[data-config-kind]');
  if (!field || !row) return;
  const config = getActiveCommandConfig();
  const kind = row.dataset.configKind;
  const index = Number(row.dataset.configIndex);
  if (kind === 'templates') {
    const oldAction = row.dataset.configAction;
    if (field.dataset.configField === 'action') {
      const nextAction = String(field.value || '').trim().replace(/\s+/g, ' ');
      if (!nextAction || nextAction === oldAction) return;
      // A partial key such as "ban" while typing "ban bolo" belongs to another row.
      if (Object.keys(config.templates).some((key) => key !== oldAction && normalizeCommandKey(key) === normalizeCommandKey(nextAction))) return;
      const body = config.templates[oldAction] || '';
      delete config.templates[oldAction];
      config.templates[nextAction] = body;
      row.dataset.configAction = nextAction;
    } else if (field.dataset.configField === 'body') {
      if (!field.value.trim()) return;
      config.templates[oldAction] = field.value;
    }
  } else {
    const item = config[kind][index];
    if (!item) return;
    // Clearing a code while retyping must not let normalization remove its row.
    if (field.dataset.configField === 'code' && !field.value.trim()) return;
    if (field.dataset.configField === 'aliases') item.aliases = splitAliases(field.value);
    else if (field.dataset.configField === 'level') item.level = Math.max(1, Number(field.value) || 1);
    else item[field.dataset.configField] = field.value.trim();
    if (field.dataset.configField === 'action') item.action = field.value.trim().toLowerCase();
  }
  saveState();
  updateCommandAssist(false);
}
function addGroupConfiguration(kind) {
  const config = getActiveCommandConfig();
  const preservedConfig = {
    punishments: config.punishments.map((item) => ({ ...item, aliases: [...item.aliases] })),
    violations: config.violations.map((item) => ({ ...item, aliases: [...item.aliases] })),
    templates: { ...config.templates }
  };
  if (kind === 'punishments') {
    let code = 'new-code'; let suffix = 1;
    while (preservedConfig.punishments.some((item) => item.code === code)) code = `new-code-${suffix++}`;
    preservedConfig.punishments.push({ code, label:'New punishment', action:'warn', level:1, aliases:[] });
  }
  if (kind === 'violations') {
    let code = 'new-rule'; let suffix = 1;
    while (preservedConfig.violations.some((item) => item.code === code)) code = `new-rule-${suffix++}`;
    preservedConfig.violations.push({ code, label:'New rule violation', aliases:[] });
  }
  if (kind === 'templates') {
    let action = 'custom';
    let suffix = 1;
    while (preservedConfig.templates[action]) action = `custom-${suffix++}`;
    preservedConfig.templates[action] = '{{name}}, moderation action for {{reason}}.';
  }
  ensureGroupDetails(activeGroup).commands = preservedConfig;
  saveState();
  flushWorkspaceSync();
  renderGroupConfiguration();
  updateCommandAssist(false);
  const list = { punishments: punishmentConfigList, violations: violationConfigList, templates: templateConfigList }[kind];
  const newestRow = list?.querySelector('.config-row:last-of-type');
  newestRow?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  newestRow?.querySelector('input, textarea')?.focus({ preventScroll: true });
}
function removeGroupConfiguration(row) {
  const config = getActiveCommandConfig();
  const kind = row.dataset.configKind;
  if (kind === 'templates') delete config.templates[row.dataset.configAction];
  else config[kind].splice(Number(row.dataset.configIndex), 1);
  saveState();
  flushWorkspaceSync();
  renderGroupConfiguration();
  updateCommandAssist(false);
}
function saveGroupDocument(field, value) {
  ensureGroupDetails(activeGroup)[field] = value;
  saveState();
}
function searchGroupDocument(input, documentInput, status, label) {
  const query = input.value.trim().toLowerCase();
  if (!query) { status.textContent = `Search within this group’s ${label}.`; return; }
  const text = documentInput.value.toLowerCase();
  const index = text.indexOf(query);
  status.textContent = index === -1 ? `No matches found in ${label}.` : `Match found in ${label}.`;
  if (index !== -1) documentInput.setSelectionRange(index, index + query.length);
}
function helpfulHintsEnabled() { return appState.profile.helpfulHints !== false; }
function syncHelpfulHints() { helpfulHintNotes.forEach((note) => { note.hidden = !helpfulHintsEnabled(); }); if (helpfulHintNote) helpfulHintNote.hidden = (generatedMessage.textContent || '').length < 190 && !helpfulHintsEnabled(); }
function renderSettings() { document.querySelector('#profile-name-input').value = appState.profile.name; if (helpfulHintsToggle) helpfulHintsToggle.checked = helpfulHintsEnabled(); document.querySelector('#group-name-input').value = activeGroup; renderGroupsList(); if (!document.querySelector('#developer-panel').hidden) renderDeveloperPanel(); }
function addDebugLog(message) { debugEvents.unshift(`[${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}] ${message}`); if (debugEvents.length > 30) debugEvents.pop(); if (!document.querySelector('#developer-panel').hidden) renderDeveloperPanel(); }
function renderDeveloperPanel() {
  document.querySelector('#dev-active-group').textContent = activeGroup;
  document.querySelector('#dev-history-count').textContent = history.length;
  document.querySelector('#dev-theme').textContent = document.documentElement.dataset.theme === 'light' ? 'Light' : 'Dark';
  document.querySelector('#dev-view').textContent = activeView;
  const parsed = parsePrompt(promptInput.value);
  document.querySelector('#dev-parser-output').textContent = `Input: ${promptInput.value || '(empty)'}\nPlayer: ${parsed.player}\nAction: ${parsed.action === 'warn' ? `warning ${parsed.level}` : parsed.action}\nReason: ${parsed.reason}\nOutput: ${createMessage(parsed)}`;
  document.querySelector('#dev-group-stats').innerHTML = Object.entries(appState.groups).map(([name, entries]) => `<div class="dev-stat-row"><span>${escapeHtml(name)}</span><strong>${entries.length}</strong></div>`).join('');
  void renderBugReports();
  const storageLines = Object.keys(localStorage).map((key) => `${key} · ${String(localStorage.getItem(key)).length} characters`);
  document.querySelector('#dev-storage-output').textContent = storageLines.length ? storageLines.join('\n') : 'No local storage entries.';
  document.querySelector('#dev-log').textContent = debugEvents.length ? debugEvents.join('\n') : 'No events yet.';
}
async function renderBugReports() {
  if (document.querySelector('#developer-panel').hidden) return;
  const container = document.querySelector('#dev-bug-reports');
  if (supabaseClient && isAuthenticated) {
    const { data, error } = await supabaseClient.from('modlogs_bug_reports').select('id,report,created_at').order('created_at', { ascending:false });
    if (error) { container.innerHTML = `<p class="developer-note">Could not load shared reports. Run supabase-bug-reports.sql in the Supabase SQL Editor. ${escapeHtml(error.message)}</p>`; return; }
    container.innerHTML = data.length ? data.map((r) => `<article class="bug-report-entry"><div class="bug-report-entry-heading"><small>${escapeHtml(new Date(r.created_at).toLocaleString())}</small><button type="button" class="small-action danger-action" data-delete-bug-report="${r.id}">Delete</button></div><p>${escapeHtml(r.report)}</p></article>`).join('') : '<p class="developer-note">No shared bug reports available for this account.</p>';
    return;
  }
  const reports = JSON.parse(localStorage.getItem('modlogs-bug-reports') || '[]');
  container.innerHTML = (supabaseClient ? '<p class="developer-note">Sign in with the developer account to view shared reports.</p>' : '') + (reports.length ? reports.map((r, i) => `<article class="bug-report-entry"><div class="bug-report-entry-heading"><small>${escapeHtml(new Date(r.createdAt).toLocaleString())}</small><button type="button" class="small-action danger-action" data-delete-bug-report="${i}">Delete</button></div><p>${escapeHtml(r.text)}</p></article>`).join('') : '<p class="developer-note">No reports saved on this device.</p>');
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
  if (document.documentElement.dataset.developer !== 'true') {
    message.textContent = 'Sign in with the developer account to open this panel.';
    message.className = 'dev-message error';
    return;
  }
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
function saveShiftState() {
  const details = ensureGroupDetails(activeGroup);
  details.shiftState = { ...shiftState };
  localStorage.setItem('modlogs-shift', JSON.stringify(shiftState));
  scheduleWorkspaceSync();
}
function saveShiftHistory() {
  const nextHistory = shiftHistory.slice(0, 100);
  ensureGroupDetails(activeGroup).shiftHistory = nextHistory;
  localStorage.setItem('modlogs-shift-history', JSON.stringify(nextHistory));
  scheduleWorkspaceSync();
}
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
    shiftHistoryList.innerHTML = `<div class="empty-history">No completed shifts yet.${helpfulHintsEnabled() ? ' Start a shift from the sidebar to begin tracking work time.' : ''}</div>`;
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
  appState.groupDetails[newName] = ensureGroupDetails(activeGroup);
  delete appState.groups[activeGroup];
  delete appState.groupDetails[activeGroup];
  activeGroup = newName;
  saveState();
  renderGroupSelect(); renderProfile(); renderSettings(); renderGroupsView(); addDebugLog(`Renamed group to ${newName}`); showToast('Group renamed');
}
function addGroup() {
  const input = document.querySelector('#new-group-input');
  const name = input.value.trim();
  if (!name) { showToast('Enter a group name first'); return; }
  if (appState.groups[name]) { showToast('That group already exists'); return; }
  appState.groups[name] = [];
  appState.groupDetails[name] = { rules:'', ranks:'', commands:buildDefaultCommandConfig(), shiftHistory:[], shiftState:null };
  activeGroup = name;
  history = [];
  activateGroupData(activeGroup);
  saveState();
  input.value = '';
  renderGroupSelect(); renderProfile(); renderSettings(); renderGroupsView(); renderHistory(); renderHistoryView(); addDebugLog(`Added group ${name}`); showToast(`${name} added`);
}
function exportData() {
  const payload = { app: 'ModLogs', version: APP_VERSION, exportedAt: new Date().toISOString(), activeGroup, profile: appState.profile, groups: appState.groups, groupDetails: appState.groupDetails };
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
        appState.groups = groups; appState.groupDetails = imported.groupDetails || {}; normalizeGroupDetails(); appState.profile = imported.profile || appState.profile; activeGroup = groups[imported.activeGroup] ? imported.activeGroup : Object.keys(groups)[0]; history = appState.groups[activeGroup] || []; activateGroupData(activeGroup);
        saveState(); renderGroupSelect(); renderProfile(); renderSettings(); renderGroupsView(); renderHistory(); renderHistoryView(); addDebugLog('Imported workspace backup'); showToast('Backup imported');
      });
    } catch { showToast('That backup file is not valid.'); }
  };
  reader.readAsText(file);
}
function resetDemoData() {
  showConfirmModal('Reset demo data?', 'This will replace all groups, history, and profile data with the demo state.', 'Reset demo', 'RESET DEMO DATA', () => {
    appState.groups = { 'No Group': starterHistory.map((item) => ({ ...item })) }; appState.groupDetails = { 'No Group': { rules:'', ranks:'', commands:buildDefaultCommandConfig(), shiftHistory:[], shiftState:null } }; appState.profile = { name: 'User', role: 'Administrator' }; activeGroup = 'No Group'; history = appState.groups[activeGroup]; shiftHistory = []; shiftState = { status:'idle', activeMs:0, lastResumedAt:null }; saveState(); renderGroupSelect(); renderProfile(); renderSettings(); renderGroupsView(); renderHistory(); renderHistoryView(); renderShiftHistory(); renderShiftTracker(); addDebugLog('Reset demo data'); showToast('Demo data reset');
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

const COMMAND_DEFINITIONS = Object.freeze([
  { action:'warn', label:'Warning 1', aliases:['w1'], preferred:'w1', level:1 },
  { action:'warn', label:'Warning 2', aliases:['w2'], preferred:'w2', level:2 },
  { action:'warn', label:'Warning 3', aliases:['w3'], preferred:'w3', level:3 },
  { action:'warn', label:'Warning', aliases:['warn', 'warning'], preferred:'warn', level:1 },
  { action:'verbal', label:'Verbal warning', aliases:['vw', 'verbal warning'], preferred:'vw' },
  { action:'kick', label:'Kick', aliases:['kick', 'kicked'], preferred:'kick' },
  { action:'ban', label:'Ban', aliases:['ban', 'banned'], preferred:'ban' },
  { action:'jail', label:'Jail', aliases:['jail', 'jailed'], preferred:'jail' },
  { action:'load', label:'Load', aliases:['load', 'loaded'], preferred:'load' },
  { action:'mute', label:'Mute', aliases:['mute'], preferred:'mute' },
  { action:'unmute', label:'Unmute', aliases:['unmute'], preferred:'unmute' },
  { action:'remind', label:'Reminder', aliases:['remind'], preferred:'remind' }
]);
const reasonMap = { rdm:'RDM (Random Deathmatch)', 'random deathmatch':'RDM (Random Deathmatch)', exploiting:'exploiting', exploit:'exploiting', harassment:'harassment', spam:'spam', trolling:'trolling', 'fail rp':'FailRP', failrp:'FailRP', disrespect:'disrespectful behavior', 'safe chat':'using inappropriate language' };
const preferredViolationKeys = { failrp:'fail rp', 'random deathmatch':'rdm', exploit:'exploiting' };
const DEFAULT_MESSAGE_TEMPLATES = Object.freeze({
  warn:'{{name}}, you are being given warning {{level}} for {{reason}}. Please correct this behavior before continuing. Further violations may result in additional moderation action.',
  verbal:'{{name}}, this is a verbal warning for {{reason}}. Please correct this behavior before continuing. Further violations may result in a formal warning or further moderation action.',
  kick:'{{name}}, you are being kicked for {{reason}}. Do not return within 30 minutes or you may be banned.',
  ban:'{{name}}, you are being banned for {{reason}}. Do not attempt to evade this ban with an alternate account.',
  jail:'{{name}}, you are being jailed for {{reason}}. Please follow the server rules before returning.',
  load:'{{name}}, you are about to be loaded for {{reason}}. Please do not repeat this action again as you will be moderated.',
  mute:'{{name}}, you are being muted for {{reason}}. You may speak again when the moderation period ends. Please keep chat respectful.',
  unmute:'{{name}}, your mute has been removed. Please keep chat respectful and follow the server rules going forward.',
  remind:'{{name}}, this is a reminder to follow the server rules regarding {{reason}}. Thank you for helping keep the server fair.'
});

function splitAliases(value) {
  return (Array.isArray(value) ? value : String(value || '').split(/[,\n]/)).map((alias) => String(alias).trim().toLowerCase()).filter(Boolean);
}
function normalizeCommandKey(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}
function buildDefaultCommandConfig() {
  const violationKeys = [...new Set(Object.keys(reasonMap).map((key) => preferredViolationKeys[key] || key))];
  const violations = violationKeys.map((code) => ({ code, label:reasonMap[code], aliases:Object.keys(reasonMap).filter((key) => (preferredViolationKeys[key] || key) === code && key !== code) }));
  return {
    punishments: COMMAND_DEFINITIONS.map((definition) => ({ code:definition.preferred, label:definition.label, action:definition.action, level:definition.level || 1, aliases:definition.aliases.filter((alias) => alias !== definition.preferred) })),
    violations,
    templates: { ...DEFAULT_MESSAGE_TEMPLATES }
  };
}
function normalizeCommandConfig(value) {
  const fallback = buildDefaultCommandConfig();
  const source = value && typeof value === 'object' ? value : {};
  const punishments = Array.isArray(source.punishments) ? source.punishments.map((item) => {
    const code = String(item?.code || item?.preferred || '').trim();
    if (!code) return null;
    return { code, label:String(item.label || code), action:String(item.action || 'warn').trim().toLowerCase() || 'warn', level:Math.max(1, Number(item.level) || 1), aliases:splitAliases(item.aliases).filter((alias) => alias !== code) };
  }).filter(Boolean) : fallback.punishments;
  const violations = Array.isArray(source.violations) ? source.violations.map((item) => {
    const code = String(item?.code || '').trim();
    if (!code) return null;
    return { code, label:String(item.label || code), aliases:splitAliases(item.aliases).filter((alias) => alias !== code) };
  }).filter(Boolean) : fallback.violations;
  const templates = source.templates && typeof source.templates === 'object' ? Object.fromEntries(Object.entries(source.templates).filter(([action, body]) => String(action).trim() && typeof body === 'string' && body.trim()).map(([action, body]) => [String(action).trim().replace(/\s+/g, ' '), body])) : { ...fallback.templates };
  return { punishments, violations, templates };
}
commandConfigFactory = buildDefaultCommandConfig;
normalizeGroupDetails();
activateGroupData(activeGroup, true);
saveState();

function getActiveCommandConfig() {
  return ensureGroupDetails(activeGroup).commands;
}
function getActiveCommandDefinitions() {
  const baseDefinitions = getActiveCommandConfig().punishments.map((definition) => ({ ...definition, aliases:[definition.code, ...definition.aliases].map((alias) => normalizeCommandKey(alias)).filter((alias, index, list) => list.indexOf(alias) === index), preferred:definition.code }));
  // Suggestions and command recognition must come from this group's punishment
  // list. Message templates are output formats, not additional punishment codes.
  return baseDefinitions;
}
function getActiveReasonMap() {
  const map = {};
  getActiveCommandConfig().violations.forEach((definition) => [definition.code, ...definition.aliases].forEach((alias) => { map[normalizeCommandKey(alias)] = definition.label; }));
  return map;
}
function getPunishmentSuggestions() {
  return getActiveCommandDefinitions().map((definition) => ({ kind:'punishment', insert:definition.preferred, code:definition.preferred, label:definition.label }));
}
function getViolationSuggestions() {
  return getActiveCommandConfig().violations.map((definition) => ({ kind:'violation', insert:definition.code, code:definition.code, label:definition.label }));
}

function getCommandDefinition(token) {
  const normalized = normalizeCommandKey(token);
  return getActiveCommandDefinitions().find((definition) => definition.aliases.includes(normalized));
}
function findCommandMatch(text) {
  const aliases = getActiveCommandDefinitions().flatMap((definition) => definition.aliases).sort((a, b) => b.length - a.length);
  if (!aliases.length) return null;
  const pattern = aliases.map((alias) => alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return String(text || '').match(new RegExp(`\\b(${pattern})\\b`, 'i'));
}
function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function parsePrompt(raw) {
  const text = raw.trim().replace(/\s+/g, ' ');
  const actionMatch = findCommandMatch(text);
  let action = 'warn';
  let level = 1;
  let player = '';
  let reasonInput = '';
  let commandToken = '';

  if (actionMatch) {
    const token = actionMatch[1].toLowerCase();
    const definition = getCommandDefinition(token);
    commandToken = token;
    action = definition?.action || 'warn';
    level = definition?.level || 1;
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

  const activeReasonMap = getActiveReasonMap();
  const lowerReason = reasonInput.toLowerCase().replace(/\s+/g, ' ').trim();
  const reasonKey = Object.keys(activeReasonMap).find((key) => lowerReason === key);
  const reason = reasonKey ? activeReasonMap[reasonKey] : (reasonInput || 'a rule violation');
  return { raw:text, action, player:player || 'the player', reason, reasonInput, reasonKey:reasonKey || '', commandToken, level };
}

function editDistance(left, right) {
  const a = String(left || '').toLowerCase();
  const b = String(right || '').toLowerCase();
  const row = Array.from({ length:b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length];
}

function closestCommand(query) {
  const normalized = String(query || '').toLowerCase();
  const candidates = getActiveCommandDefinitions().flatMap((definition) => definition.aliases.map((alias) => ({ alias, preferred:definition.preferred })));
  return candidates.sort((left, right) => editDistance(normalized, left.alias) - editDistance(normalized, right.alias))[0];
}

function looksLikePunishmentCode(value) {
  const token = String(value || '').toLowerCase();
  return getActiveCommandDefinitions().some((definition) => definition.aliases.some((alias) => alias.startsWith(token) || token.startsWith(alias))) || /^(?:w\d*|vw|verbal|warn|warning|kick|kicked|ban|banned|jail|jailed|load|loaded|mute|unmute|remind)/i.test(token);
}

function validateCommand(raw) {
  const text = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!text) return { valid:false, status:'incomplete', message:'Type a username, punishment, and reason.' };

  const commandMatch = findCommandMatch(text);
  if (!commandMatch) {
    const tokens = text.split(' ');
    if (tokens.length < 2) return { valid:false, status:'incomplete', message:'Add a punishment code, such as w1, kick, or ban.' };
    const candidate = looksLikePunishmentCode(tokens[0]) ? tokens[0] : tokens[1];
    return { valid:false, status:'error', message:`Unknown punishment code “${candidate}”.` };
  }

  const details = parsePrompt(text);
  const config = getActiveCommandConfig();
  const baseCommand = config.punishments.some((definition) => [definition.code, ...definition.aliases].some((alias) => normalizeCommandKey(alias) === details.commandToken));
  const usesTemplateCommand = !baseCommand && Object.keys(config.templates).some((key) => normalizeCommandKey(key) === details.commandToken);
  if (!details.reasonInput.trim() && !usesTemplateCommand) return { valid:false, status:'incomplete', details, message:'Add a rule violation after the punishment code.' };
  if (!details.player || details.player === 'the player') return { valid:false, status:'incomplete', details, message:'Add the player username.' };

  if (!details.reasonKey) return { valid:true, status:'warning', details, message:'Custom reason accepted.' };
  return { valid:true, status:'success', details, message:'Ready to preview.' };
}

function inputContext() {
  const value = promptInput.value;
  const caret = promptInput.selectionStart ?? value.length;
  const left = value.slice(0, caret);
  const tokenMatch = /\S*$/.exec(left);
  const currentToken = tokenMatch ? tokenMatch[0] : '';
  const tokenStart = caret - currentToken.length;
  const leftTrimmed = left.trim();
  const tokens = leftTrimmed ? leftTrimmed.split(/\s+/) : [];
  const tokenIndex = left.endsWith(' ') ? tokens.length : Math.max(0, tokens.length - 1);
  const firstDefinition = getCommandDefinition(tokens[0]);
  const fullMatch = findCommandMatch(value);
  let kind = '';
  let query = currentToken;
  let replacementStart = tokenStart;

  if (!firstDefinition && tokenIndex === 1) {
    kind = 'punishment';
  } else if (fullMatch) {
    const commandEnd = fullMatch.index + fullMatch[0].length;
    const commandAtStart = fullMatch.index === 0;
    let reasonStart = commandEnd;
    if (commandAtStart) {
      const playerMatch = /^\s*\S+\s*/.exec(value.slice(commandEnd));
      if (playerMatch) reasonStart = commandEnd + playerMatch[0].length;
    }
    const minimumReasonIndex = commandAtStart ? 2 : 2;
    if (tokenIndex >= minimumReasonIndex) {
      kind = 'violation';
      query = value.slice(reasonStart, caret).trim();
      replacementStart = reasonStart;
    }
  }
  return { value, caret, kind, query, replacementStart };
}

function rankedSuggestions(query, items) {
  const normalized = String(query || '').toLowerCase().trim();
  return items.map((item) => {
    const haystack = `${item.insert} ${item.label}`.toLowerCase();
    const starts = !normalized || item.insert.toLowerCase().startsWith(normalized);
    const includes = !normalized || haystack.includes(normalized);
    const distance = normalized ? editDistance(normalized, item.insert) : 0;
    return { ...item, score:starts ? 0 : includes ? 1 : distance <= 3 ? 2 : 9, distance };
  }).filter((item) => item.score < 9).sort((left, right) => left.score - right.score || left.distance - right.distance).slice(0, 8);
}

function suggestionsForContext(context) {
  if (context.kind === 'punishment') return rankedSuggestions(context.query, getPunishmentSuggestions());
  if (context.kind === 'violation') return rankedSuggestions(context.query, getViolationSuggestions());
  return [];
}

function hideCommandSuggestions() {
  suggestionState = { items:[], activeIndex:-1, tokenStart:0, caret:0, kind:'' };
  commandSuggestionsMenu.hidden = true;
  promptInput.setAttribute('aria-expanded', 'false');
  promptInput.removeAttribute('aria-activedescendant');
}

function renderCommandSuggestions(items, context) {
  suggestionState = { items, activeIndex:items.length ? 0 : -1, tokenStart:context.replacementStart, caret:context.caret, kind:context.kind };
  commandSuggestionsMenu.innerHTML = '';
  if (!items.length) {
    hideCommandSuggestions();
    return;
  }
  items.forEach((item, index) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = `command-suggestion${index === 0 ? ' is-highlighted' : ''}`;
    option.id = `command-suggestion-${index}`;
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
    option.dataset.suggestionIndex = String(index);
    const code = document.createElement('span');
    code.className = 'command-suggestion-code';
    code.textContent = item.code;
    const label = document.createElement('span');
    label.className = 'command-suggestion-label';
    label.textContent = item.label;
    const kind = document.createElement('span');
    kind.className = 'command-suggestion-kind';
    kind.textContent = item.kind === 'punishment' ? 'punishment' : 'violation';
    option.append(code, label, kind);
    commandSuggestionsMenu.append(option);
  });
  commandSuggestionsMenu.hidden = false;
  promptInput.setAttribute('aria-expanded', 'true');
  promptInput.setAttribute('aria-activedescendant', 'command-suggestion-0');
}

function moveSuggestion(direction) {
  if (suggestionState.items.length === 0) return;
  const next = (suggestionState.activeIndex + direction + suggestionState.items.length) % suggestionState.items.length;
  suggestionState.activeIndex = next;
  [...commandSuggestionsMenu.children].forEach((option, index) => {
    const active = index === next;
    option.classList.toggle('is-highlighted', active);
    option.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  promptInput.setAttribute('aria-activedescendant', `command-suggestion-${next}`);
}

function acceptSuggestion(index = suggestionState.activeIndex) {
  const item = suggestionState.items[index];
  if (!item) return;
  const value = promptInput.value;
  const start = suggestionState.tokenStart;
  const caret = suggestionState.caret;
  const before = value.slice(0, start);
  const after = value.slice(caret);
  const spacedBefore = before && !/\s$/.test(before) ? `${before} ` : before;
  const needsSpaceAfter = !after.startsWith(' ') && !value.slice(0, caret).endsWith(' ');
  const inserted = `${item.insert}${needsSpaceAfter ? ' ' : ''}`;
  promptInput.value = `${spacedBefore}${inserted}${after}`;
  const nextCaret = spacedBefore.length + inserted.length;
  promptInput.setSelectionRange(nextCaret, nextCaret);
  promptInput.dispatchEvent(new Event('input', { bubbles:true }));
  if (item.kind === 'violation') hideCommandSuggestions();
}

function setCommandFeedback(validation) {
  commandFeedback.className = `command-feedback${validation.status === 'warning' ? ' is-warning' : validation.status === 'error' ? ' is-error' : ''}`;
  commandFeedback.replaceChildren();
  const dot = document.createElement('span');
  dot.className = 'green-dot';
  commandFeedback.append(dot, document.createTextNode(` ${validation.message}`));
}

function updatePromptHighlight() {
  const value = promptInput.value;
  const segments = [];
  const addSegment = (start, end, className) => {
    if (end > start) segments.push({ start, end, className });
  };
  const commandMatch = findCommandMatch(value);
  if (commandMatch) {
    const commandStart = commandMatch.index;
    const commandEnd = commandStart + commandMatch[0].length;
    addSegment(commandStart, commandEnd, 'prompt-token-punishment');
    const before = value.slice(0, commandStart);
    const beforeStart = before.search(/\S/);
    const beforeEnd = before.search(/\s*$/);
    if (beforeStart !== -1) {
      addSegment(beforeStart, beforeEnd === -1 ? commandStart : beforeEnd, 'prompt-token-username');
      const afterStart = commandEnd;
      const after = value.slice(afterStart);
      const reasonOffset = after.search(/\S/);
      let reasonStart = reasonOffset === -1 ? value.length : afterStart + reasonOffset;
      if (getCommandDefinition(commandMatch[1])?.action === 'warn') {
        const level = value.slice(reasonStart).match(/^[1-3](?=\s|$)\s*/);
        if (level) {
          addSegment(reasonStart, reasonStart + level[0].length, 'prompt-token-punishment');
          reasonStart += level[0].length;
        }
      }
      addSegment(reasonStart, value.length, 'prompt-token-violation');
    } else {
      let afterStart = commandEnd;
      const level = value.slice(afterStart).match(/^\s*[1-3](?=\s|$)\s*/);
      if (level) {
        addSegment(afterStart + level[0].search(/\S/), afterStart + level[0].length, 'prompt-token-punishment');
        afterStart += level[0].length;
      }
      const player = value.slice(afterStart).match(/^\s*\S+/);
      if (player) {
        const playerStart = afterStart + player[0].search(/\S/);
        addSegment(playerStart, afterStart + player[0].length, 'prompt-token-username');
        addSegment(afterStart + player[0].length, value.length, 'prompt-token-violation');
      }
    }
  } else {
    const username = value.match(/^\s*\S+/);
    if (username) {
      const start = username[0].search(/\S/);
      addSegment(start, username[0].length, 'prompt-token-username');
      addSegment(username[0].length, value.length, 'prompt-token-violation');
    }
  }
  segments.sort((left, right) => left.start - right.start);
  let cursor = 0;
  promptHighlight.innerHTML = segments.map(({ start, end, className }) => {
    const plain = escapeHtml(value.slice(cursor, start));
    const colored = `<span class="${className}">${escapeHtml(value.slice(start, end))}</span>`;
    cursor = end;
    return plain + colored;
  }).join('') + escapeHtml(value.slice(cursor)) + (value.endsWith('\n') ? '<br>' : '');
  promptHighlight.scrollTop = promptInput.scrollTop;
  promptHighlight.scrollLeft = promptInput.scrollLeft;
}

function updateLivePreview(validation) {
  updatePromptHighlight();
  updateMessageLimit();
}

function updateCommandAssist(showSuggestions = true) {
  const validation = validateCommand(promptInput.value);
  window.clearTimeout(customFeedbackTimer);
  if (validation.status === 'warning' && validation.message.startsWith('Custom reason')) {
    setCommandFeedback({ status:'success', message:'Ready to preview.' });
    const feedbackValue = promptInput.value;
    customFeedbackTimer = window.setTimeout(() => {
      if (promptInput.value === feedbackValue) setCommandFeedback(validation);
    }, 500);
  } else {
    setCommandFeedback(validation);
  }
  updateLivePreview(validation);
  if (!showSuggestions || document.activeElement !== promptInput) {
    hideCommandSuggestions();
    return validation;
  }
  const context = inputContext();
  const items = suggestionsForContext(context);
  if (items.length) renderCommandSuggestions(items, context);
  else hideCommandSuggestions();
  return validation;
}

function getTemplateForDetails(details) {
  const templates = getActiveCommandConfig().templates || {};
  const commandText = normalizeCommandKey(`${details.commandToken || details.action} ${details.reasonInput || ''}`);
  const matchingEntry = Object.entries(templates)
    .map(([key, body]) => ({ key: normalizeCommandKey(key), body }))
    .filter(({ key }) => key === details.action || key === normalizeCommandKey(details.commandToken) || commandText === key || commandText.startsWith(`${key} `))
    .sort((left, right) => right.key.length - left.key.length)[0];
  return matchingEntry ? matchingEntry.body : null;
}

function templateValue(key, details) {
  const normalizedKey = normalizeCommandKey(key);
  const name = details.player.charAt(0).toUpperCase() + details.player.slice(1);
  const values = {
    name,
    player:details.player,
    username:details.player,
    reason:details.reason,
    violation:details.reason,
    level:details.level,
    action:details.action,
    punishment:details.action,
    command:details.commandToken || details.action,
    code:details.commandToken || details.action,
    group:activeGroup,
    groupname:activeGroup,
    input:details.raw
  };
  if (Object.prototype.hasOwnProperty.call(values, normalizedKey)) return values[normalizedKey];
  const inputTokens = String(details.raw || '').toLowerCase().split(/\s+/).filter(Boolean);
  return inputTokens.includes(normalizedKey) ? normalizedKey : '';
}

function createMessage(details) {
  const name = details.player.charAt(0).toUpperCase() + details.player.slice(1);
  const template = getTemplateForDetails(details) || DEFAULT_MESSAGE_TEMPLATES[details.action] || '{{name}}, you are being moderated for {{reason}}.';
  return fitRobloxMessage(template.replace(/\{\{\s*([a-z][a-z0-9_-]*)\s*\}\}/gi, (_match, key) => templateValue(key, details)));
}

function fitRobloxMessage(message) {
  const normalized = String(message || '').trim();
  if (normalized.length <= GENERATED_MESSAGE_LIMIT) return normalized;
  const clipped = normalized.slice(0, GENERATED_MESSAGE_LIMIT - 1);
  const boundary = clipped.lastIndexOf(' ');
  return `${(boundary > 120 ? clipped.slice(0, boundary) : clipped).trim()}…`;
}

function updateMessageLimit() {
  const length = Math.min((generatedMessage.textContent || '').length, GENERATED_MESSAGE_LIMIT);
  if (messageLimit) messageLimit.textContent = `${length} / ${GENERATED_MESSAGE_LIMIT}`;
  if (helpfulHintNote) {
    const nearLimit = length >= 190;
    helpfulHintNote.textContent = nearLimit ? 'Character limit almost hit. Be careful!' : 'Hint: username + punishment + reason';
    helpfulHintNote.hidden = !nearLimit && !helpfulHintsEnabled();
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
  // Keep every generated message, including repeated commands for the same user.
  // Each entry has its own id/timestamp so duplicate tests remain visible in history.
  history = [item, ...history].slice(0, 500);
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
  return `<svg class="action-icon" aria-hidden="true"><use href="#icon-${tone}"/></svg>`;
}
function renderHistory() {
  renderTodayStats();
  if (!history.length) { historyList.innerHTML = `<div class="empty-history">No recent messages yet.${helpfulHintsEnabled() ? ' Try the message generator to create one.' : ''}</div>`; return; }
  // The generator card is only a preview; older entries remain in the full History view.
  historyList.innerHTML = history.slice(0, 3).map((item) => `<div class="history-item"><span class="history-icon action-${actionTone(item.action)}">${iconForAction(item.action)}</span><div class="history-copy"><strong>${escapeHtml(item.prompt)}</strong><small>${item.action} · Local template</small></div><span class="history-time">${item.time}</span></div>`).join('');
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
      ? `<div class="card empty-history-page history-empty-prompt"><div><span class="section-kicker">YOUR HISTORY</span><h2>No messages yet</h2>${helpfulHintsEnabled() ? '<p>Generate a moderation message and it will appear here.</p><button class="small-action" id="empty-history-generator" type="button">Go to message generator</button>' : ''}</div></div>`
      : `<div class="card empty-history-page">${searchTerm ? 'No messages found for that username.' : 'No messages saved for this day yet.'}</div>`;
    return;
  }
  const groups = entries.reduce((result, item) => { const key = dayKey(item.createdAt); (result[key] ||= []).push(item); return result; }, {});
  historyGroups.innerHTML = Object.entries(groups).map(([key, items]) => `<section class="history-group"><div class="history-group-heading"><div><span class="section-kicker">${dayLabel(key).toUpperCase()}</span><h2>${items.length} message${items.length === 1 ? '' : 's'}</h2></div><span class="history-date">${key}</span></div>${items.map((item) => `<article class="history-full-item"><div class="history-full-top"><div><span class="history-icon action-${actionTone(item.action)}">${iconForAction(item.action)}</span><strong>${escapeHtml(item.prompt)}</strong></div><div class="history-item-actions"><span class="history-action action-${actionTone(item.action)}">${escapeHtml(item.action)}</span><button type="button" class="copy-history-button" data-copy-history="${item.id}" aria-label="Copy ${escapeHtml(item.prompt)}">Copy</button><button type="button" class="delete-history-button" data-delete-history="${item.id}" aria-label="Delete ${escapeHtml(item.prompt)}">Delete</button></div></div><p>${escapeHtml(fitRobloxMessage(item.message || createMessage(parsePrompt(item.prompt))))}</p><small>${new Date(item.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small></article>`).join('')}</section>`).join('');
}
function escapeHtml(value) { return value.replace(/[&<>'"]/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#039;', '"':'&quot;' }[char])); }
function generate() {
  const raw = promptInput.value.trim();
  if (!raw) { promptInput.focus(); showToast('Add a moderation note first.'); return; }

  const validation = validateCommand(raw);
  updateCommandAssist(false);
  if (!validation.valid) {
    promptInput.focus();
    showToast(validation.message);
    return;
  }
  const details = validation.details;
  generatedMessage.textContent = createMessage(details);
  updateMessageLimit();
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

promptInput.addEventListener('input', () => { charCount.textContent = `${promptInput.value.length} / 500`; copyButton.disabled = true; updateCommandAssist(); if (!document.querySelector('#developer-panel').hidden) renderDeveloperPanel(); });
promptInput.addEventListener('scroll', () => { promptHighlight.scrollTop = promptInput.scrollTop; promptHighlight.scrollLeft = promptInput.scrollLeft; });
generatedMessage.addEventListener('input', () => {
  if (generatedMessage.textContent.length > GENERATED_MESSAGE_LIMIT) {
    generatedMessage.textContent = fitRobloxMessage(generatedMessage.textContent);
    const range = document.createRange();
    range.selectNodeContents(generatedMessage);
    range.collapse(false);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    showToast(`Message shortened to ${GENERATED_MESSAGE_LIMIT} characters`);
  }
  updateMessageLimit();
});
promptInput.addEventListener('keydown', (event) => {
  if (!commandSuggestionsMenu.hidden) {
    if (event.key === 'ArrowDown') { event.preventDefault(); moveSuggestion(1); return; }
    if (event.key === 'ArrowUp') { event.preventDefault(); moveSuggestion(-1); return; }
    if (event.key === 'Tab' || event.key === 'Enter') { event.preventDefault(); acceptSuggestion(); return; }
    if (event.key === 'Escape') { event.preventDefault(); hideCommandSuggestions(); return; }
  }
  if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') generate();
});
promptInput.addEventListener('blur', () => { window.setTimeout(() => { if (document.activeElement !== promptInput && !commandSuggestionsMenu.contains(document.activeElement)) hideCommandSuggestions(); }, 120); });
commandSuggestionsMenu.addEventListener('mousedown', (event) => { event.preventDefault(); });
commandSuggestionsMenu.addEventListener('click', (event) => { const option = event.target.closest('[data-suggestion-index]'); if (option) acceptSuggestion(Number(option.dataset.suggestionIndex)); });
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
groupsActiveSelect?.addEventListener('change', () => { if (!isAuthenticated) { showToast('Sign in to switch groups'); return; } loadGroup(groupsActiveSelect.value); showToast(`${activeGroup} selected`); });
groupRulesInput.addEventListener('input', () => saveGroupDocument('rules', groupRulesInput.value));
groupRanksInput.addEventListener('input', () => saveGroupDocument('ranks', groupRanksInput.value));
groupRulesInput.addEventListener('change', flushWorkspaceSync);
groupRanksInput.addEventListener('change', flushWorkspaceSync);
rulesSearch.addEventListener('input', () => searchGroupDocument(rulesSearch, groupRulesInput, rulesSearchStatus, 'rules'));
ranksSearch.addEventListener('input', () => searchGroupDocument(ranksSearch, groupRanksInput, ranksSearchStatus, 'ranks'));
[punishmentConfigList, violationConfigList, templateConfigList].forEach((list) => {
  list.addEventListener('input', handleGroupConfigurationInput);
  list.addEventListener('change', (event) => { if (event.target.closest('[data-config-field]')) flushWorkspaceSync(); });
  list.addEventListener('click', (event) => { const remove = event.target.closest('[data-remove-config]'); if (remove) removeGroupConfiguration(remove.closest('[data-config-kind]')); });
});
addPunishmentDefinitionButton.addEventListener('click', () => addGroupConfiguration('punishments'));
addViolationDefinitionButton.addEventListener('click', () => addGroupConfiguration('violations'));
addTemplateDefinitionButton.addEventListener('click', () => addGroupConfiguration('templates'));
groupConfigTabs.forEach((button) => button.addEventListener('click', () => setGroupConfigTab(button.dataset.configTab)));
document.querySelector('#save-profile').addEventListener('click', saveProfile);
helpfulHintsToggle?.addEventListener('change', () => {
  appState.profile.helpfulHints = helpfulHintsToggle.checked;
  saveState();
  renderHistory();
  renderHistoryView();
  renderShiftHistory();
  renderGroupsView();
  updateCommandAssist(false);
  syncHelpfulHints();
  showToast(helpfulHintsToggle.checked ? 'Helpful hints enabled' : 'Helpful hints disabled');
});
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
document.querySelector('#dev-bug-reports').addEventListener('click', (event) => {
  const button = event.target.closest('[data-delete-bug-report]');
  if (!button) return;
  if (supabaseClient && isAuthenticated) {
    void supabaseClient.from('modlogs_bug_reports').delete().eq('id', button.dataset.deleteBugReport).then(({ error }) => { if (error) showToast(`Could not delete report: ${error.message}`); else { showToast('Bug report deleted'); void renderBugReports(); } });
    return;
  }
  let reports = [];
  try { reports = JSON.parse(localStorage.getItem('modlogs-bug-reports') || '[]'); } catch { reports = []; }
  reports.splice(Number(button.dataset.deleteBugReport), 1);
  localStorage.setItem('modlogs-bug-reports', JSON.stringify(reports));
  void renderBugReports();
});
document.querySelector('#submit-bug-report').addEventListener('click', async () => {
  const input = document.querySelector('#bug-report-input');
  const status = document.querySelector('#bug-report-status');
  const text = input.value.trim();
  if (!text) { status.textContent = 'Describe the bug before submitting.'; return; }
  if (supabaseClient) {
    status.textContent = 'Submitting report…';
    const { error } = await supabaseClient.from('modlogs_bug_reports').insert({ reporter_id:isAuthenticated ? remoteWorkspaceUserId : null, report:text });
    if (error) { status.textContent = `Could not submit report: ${error.message}`; return; }
    input.value = '';
    status.textContent = 'Bug report submitted.';
    void renderBugReports();
    return;
  }
  let reports = [];
  try { reports = JSON.parse(localStorage.getItem('modlogs-bug-reports') || '[]'); } catch { reports = []; }
  reports.unshift({ text, createdAt: new Date().toISOString() });
  localStorage.setItem('modlogs-bug-reports', JSON.stringify(reports.slice(0, 100)));
  input.value = '';
  status.textContent = 'Saved on this device because shared reports are unavailable.';
  void renderBugReports();
});
document.querySelector('#dev-passcode').addEventListener('keydown', (event) => { if (event.key === 'Enter') unlockDeveloperPanel(); });
togglePassword?.addEventListener('click', () => {
  const showing = authPassword.type === 'text';
  authPassword.type = showing ? 'password' : 'text';
  togglePassword.textContent = showing ? 'Show' : 'Hide';
  togglePassword.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
  togglePassword.setAttribute('aria-pressed', String(!showing));
});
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
firstStartClose.addEventListener('click', () => { firstStartModal.hidden = true; });
confirmClearHistoryButton.addEventListener('click', confirmClearHistory);
cancelClearHistoryButton.addEventListener('click', hideClearHistoryModal);
privacyLink.addEventListener('click', (event) => { event.preventDefault(); showPrivacyModal(); });
closePrivacyButton.addEventListener('click', hidePrivacyModal);
firstStartSettings.addEventListener('click', () => { firstStartModal.hidden = true; const target = isAuthenticated ? 'groups' : 'signin'; switchView(target); window.history.replaceState(null, '', `#${target}`); });
accountExistsModal.addEventListener('click', (event) => { if (event.target === accountExistsModal) hideAccountExistsModal(); });
firstStartModal.addEventListener('click', (event) => { if (event.target === firstStartModal) firstStartModal.hidden = true; });
clearHistoryModal.addEventListener('click', (event) => { if (event.target === clearHistoryModal) hideClearHistoryModal(); });
privacyModal.addEventListener('click', (event) => { if (event.target === privacyModal) hidePrivacyModal(); });
document.addEventListener('keydown', (event) => { if (event.key !== 'Escape') return; if (!accountExistsModal.hidden) hideAccountExistsModal(); if (!firstStartModal.hidden) firstStartModal.hidden = true; if (!clearHistoryModal.hidden) hideClearHistoryModal(); if (!privacyModal.hidden) hidePrivacyModal(); });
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
function applyTheme(theme) { document.documentElement.dataset.theme = theme; themeToggle.querySelector('.theme-symbol').textContent = theme === 'light' ? '☾' : '☼'; themeToggle.querySelector('.theme-label').textContent = theme === 'light' ? 'Dark' : 'Light'; themeToggle.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false'); themeToggle.setAttribute('aria-label', theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'); renderGroupArtwork?.applyTheme?.(); }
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
    delete appState.groupDetails[name];
    if (activeGroup === name) { activeGroup = Object.keys(appState.groups)[0]; history = appState.groups[activeGroup] || []; activateGroupData(activeGroup); }
    saveState(); renderGroupSelect(); renderProfile(); renderSettings(); renderGroupsView(); renderHistory(); renderHistoryView(); addDebugLog(`Deleted group ${name}`); showToast(`${name} deleted`);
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
    navigator.clipboard.writeText(fitRobloxMessage(item.message || createMessage(parsePrompt(item.prompt))))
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
  const requestedView = ['home', 'generator', 'history', 'groups', 'settings', 'account', 'signin'].includes(view) ? view : 'generator';
  const currentView = (['account', 'groups'].includes(requestedView) && !isAuthenticated) ? 'signin' : requestedView;
  activeView = currentView;
  document.querySelector('#home-view').hidden = currentView !== 'home';
  document.querySelector('#generator-view').hidden = currentView !== 'generator';
  document.querySelector('#history-view').hidden = currentView !== 'history';
  document.querySelector('#groups-view').hidden = currentView !== 'groups';
  document.querySelector('#settings-view').hidden = currentView !== 'settings';
  document.querySelector('#account-view').hidden = currentView !== 'account';
  document.querySelector('#signin-view').hidden = currentView !== 'signin';
  document.querySelectorAll('[data-view]').forEach((item) => item.classList.toggle('active', item.dataset.view === currentView));
  if (currentView === 'history') renderHistoryView();
  if (currentView === 'groups') renderGroupsView();
  if (currentView === 'settings' || currentView === 'account') renderSettings();
}
document.querySelectorAll('[data-view]').forEach((item) => item.addEventListener('click', (event) => { event.preventDefault(); const target = ['account', 'groups'].includes(item.dataset.view) && !isAuthenticated ? 'signin' : item.dataset.view; switchView(target); window.history.replaceState(null, '', `#${target}`); }));
window.addEventListener('hashchange', () => switchView(window.location.hash.slice(1)));
charCount.textContent = `${promptInput.value.length} / 500`;
resultTitle.textContent = 'Waiting for your command';
// Keep the built-in demo message visible until the user explicitly generates one.
updateMessageLimit();
generatedMessage.contentEditable = 'true';
generatedMessage.classList.add('is-editable');
copyButton.disabled = true;
resultAction.textContent = 'WAITING FOR INPUT';
resultTime.textContent = 'READY';
updateCommandAssist(false);
syncHelpfulHints();
renderGroupSelect();
renderProfile();
renderGroupsView();
renderHistory();
renderShiftHistory();
const savedView = window.location.hash.slice(1);
const hasExistingWorkspace = Boolean(savedState || legacyHistory);
const isFirstVisit = !hasExistingWorkspace && localStorage.getItem('modforge-onboarded') !== 'true';
const initialView = isFirstVisit && !['history', 'groups', 'settings', 'account', 'signin'].includes(savedView) ? 'home' : (['generator', 'history', 'groups', 'settings', 'account', 'signin', 'home'].includes(savedView) ? savedView : 'generator');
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
document.querySelector('#first-start-copy').textContent = 'Change your profile name in Account. Add or rename groups and edit their rules and ranks in Groups. Your histories stay separate for each group.';
document.querySelector('#first-start-settings').textContent = 'Open Groups';
switchView(initialView);
renderShiftTracker();
shiftTimer = window.setInterval(updateShiftTimer, 1000);
initializeEmailAuth();
