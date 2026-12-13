const AUTH_TEXT = {
  om: {
    signInTab: "Seeni", signUpTab: "Akkaawunti uumi",
    signInTitle: "TechTerms seeni", signUpTitle: "Akkaawunti haaraa uumi",
    emailLabel: "Imeelii", passwordLabel: "Jecha iccitii",
    confirmLabel: "Jecha iccitii mirkaneessi", signInAction: "Seeni",
    signUpAction: "Akkaawunti uumi", forgot: "Jecha iccitii dagadtee?",
    resetTitle: "Jecha iccitii haaromsi", resetAction: "Imeelii haaromsaa ergi",
    back: "← Gara seenaa deebi'i", showPassword: "Mul'iisi", hidePassword: "Dhoksi",
    emailInvalid: "Imeelii sirrii galchi.", passwordWeak: "Jecha iccitii hanga 8, qubee guddaa/xinnaa fi lakkoofsa qabaachuu qaba.",
    passwordMismatch: "Jechootni iccitii wal hin fakkaatan.", authFailed: "Seenuun hin danda'amne.",
    setupRequired: "Supabase config hin guutamne. auth-config.js guuti.",
    resetSent: "Imeelii haaromsaa ergame.", signupSent: "Akkaawunti uumame. Imeelii kee mirkaneessi.",
    offlineSession: "Offline: seshiniin kee keessa jiru.", signedOut: "Baate.", activeRequired: "Akkaawuntii kun dhaabameera.",
    passwordReset: "Jecha iccitii haaromsuu",
    orContinue: "ykn",
    continueGoogle: "Google waliin itti fufi",
    googleFailed: "Google waliin seenuun hin danda'amne."
  },
  am: {
    signInTab: "ግባ", signUpTab: "መለያ ፍጠር",
    signInTitle: "ወደ TechTerms ግባ", signUpTitle: "አዲስ መለያ ይፍጠሩ",
    emailLabel: "ኢሜይል", passwordLabel: "የይለፍ ቃል",
    confirmLabel: "የይለፍ ቃል ያረጋግጡ", signInAction: "ግባ",
    signUpAction: "መለያ ፍጠር", forgot: "የይለፍ ቃል ረሱ?",
    resetTitle: "የይለፍ ቃል ዳግም ያስጀምሩ", resetAction: "የዳግም ኢሜይል ላክ",
    back: "← ወደ መግቢያ ተመለስ", showPassword: "አሳይ", hidePassword: "ደብቅ",
    emailInvalid: "ትክክለኛ ኢሜይል ያስገቡ።", passwordWeak: "የይለፍ ቃል ቢያንስ 8 ፊደላት፣ ትልቅ/ትንሽ ፊደል እና ቁጥር መያዝ አለበት።",
    passwordMismatch: "የይለፍ ቃሎች አይመሳሰሉም።", authFailed: "መግባት አልተቻለም።",
    setupRequired: "የSupabase ቅንብር አልተሟላም። auth-config.jsን ይሙሉ።",
    resetSent: "የዳግም ኢሜይል ተልኳል።", signupSent: "መለያ ተፈጥሯል። ኢሜይልዎን ያረጋግጡ።",
    offlineSession: "ከመስመር ውጭ: ክፍለ ጊዜዎ ተጠብቋል።", signedOut: "ወጥተዋል።", activeRequired: "ይህ መለያ ታግዷል።",
    passwordReset: "የይለፍ ቃል ዳግም",
    orContinue: "ወይም",
    continueGoogle: "በGoogle ይቀጥሉ",
    googleFailed: "በGoogle መግባት አልተቻለም።"
  },
  en: {
    signInTab: "Sign In", signUpTab: "Create Account",
    signInTitle: "Sign in to TechTerms", signUpTitle: "Create a new account",
    emailLabel: "Email", passwordLabel: "Password",
    confirmLabel: "Confirm password", signInAction: "Sign In",
    signUpAction: "Create Account", forgot: "Forgot password?",
    resetTitle: "Reset your password", resetAction: "Send reset email",
    back: "← Back to sign in", showPassword: "Show", hidePassword: "Hide",
    emailInvalid: "Enter a valid email address.", passwordWeak: "Password must be at least 8 characters with uppercase, lowercase, and a number.",
    passwordMismatch: "Passwords do not match.", authFailed: "Authentication failed.",
    setupRequired: "Supabase configuration is incomplete. Fill in auth-config.js.",
    resetSent: "Password reset email sent.", signupSent: "Account created. Check your email to confirm.",
    offlineSession: "Offline: your saved session is active.", signedOut: "Signed out.", activeRequired: "This account has been suspended.",
    passwordReset: "Password reset",
    orContinue: "or",
    continueGoogle: "Continue with Google",
    googleFailed: "Google authentication failed."
  }
};

const config = window.TECHTERMS_AUTH_CONFIG || {};
const configured = Boolean(config.supabaseUrl && config.anonKey);
const SESSION_KEY = "techterms-auth-session";
const ATTEMPT_KEY = "techterms-auth-attempts";

let session = null;
let profile = null;
let authLanguage = "om";
let authMode = "signin";
let callbacks = {};

function getElement(id) {
  return document.querySelector(`#${id}`);
}

function setText(id, value) {
  const element = getElement(id);
  if (element) element.textContent = value;
}

function setAuthMessage(message, isError = false) {
  const element = getElement("authMessage");
  if (!element) return;
  element.textContent = message;
  element.className = `auth-message ${isError ? "error" : "success"}`;
}

function sanitizeText(value, maxLength = 320) {
  return String(value)
    .normalize("NFKC")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .slice(0, maxLength)
    .trim();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(email);
}

function isStrongPassword(password) {
  return password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password);
}

function applyAuthLanguage(language) {
  authLanguage = language;
  const text = AUTH_TEXT[language];
  document.querySelectorAll("[data-auth-i18n]").forEach(element => {
    const key = element.dataset.authI18n;
    if (text[key]) element.textContent = text[key];
  });
  document.querySelectorAll("[data-auth-placeholder]").forEach(element => {
    element.placeholder = text[element.dataset.authPlaceholder];
  });
  document.documentElement.lang = language;
}

function storeSession(value) {
  session = value;
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(value));
  } catch (error) {
    setAuthMessage(AUTH_TEXT[authLanguage].authFailed, true);
  }
}

function clearSession() {
  session = null;
  profile = null;
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch (error) {
    // The in-memory session is still cleared.
  }
}

function readStoredSession() {
  try {
    const value = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    return value && value.access_token && value.refresh_token ? value : null;
  } catch (error) {
    return null;
  }
}

function checkAttemptLimit() {
  try {
    const attempts = JSON.parse(localStorage.getItem(ATTEMPT_KEY) || "null");
    if (!attempts || Date.now() - attempts.started_at > 15 * 60 * 1000) {
      localStorage.setItem(ATTEMPT_KEY, JSON.stringify({ started_at: Date.now(), count: 1 }));
      return true;
    }
    if (attempts.count >= 5) return false;
    localStorage.setItem(ATTEMPT_KEY, JSON.stringify({ ...attempts, count: attempts.count + 1 }));
    return true;
  } catch (error) {
    return true;
  }
}

async function authRequest(path, options = {}) {
  if (!configured) throw new Error(AUTH_TEXT[authLanguage].setupRequired);
  const headers = {
    apikey: config.anonKey,
    "Content-Type": "application/json",
    ...(options.headers || {})
  };
  if (session && session.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }
  const response = await fetch(`${config.supabaseUrl}${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  if (!response.ok) {
    let message = AUTH_TEXT[authLanguage].authFailed;
    try {
      const error = await response.json();
      message = sanitizeText(error.msg || error.message || error.error_description || message, 220);
    } catch (error) {
      // Keep the localized fallback.
    }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

async function apiRequest(path, options = {}) {
  if (!session) throw new Error(AUTH_TEXT[authLanguage].authFailed);
  const headers = {
    apikey: config.anonKey,
    Authorization: `Bearer ${session.access_token}`,
    "Content-Type": "application/json",
    ...(options.headers || {})
  };
  const response = await fetch(`${config.supabaseUrl}/rest/v1/${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  if (!response.ok) {
    let message = AUTH_TEXT[authLanguage].authFailed;
    try {
      const error = await response.json();
      message = sanitizeText(error.message || error.msg || message, 220);
    } catch (error) {
      // Keep the localized fallback.
    }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

async function fetchProfile() {
  if (!session || !session.user) return null;
  const rows = await apiRequest(`profiles?select=id,email,role,active,created_at&id=eq.${encodeURIComponent(session.user.id)}`);
  return rows[0] || null;
}

async function refreshSession() {
  if (!session || !session.refresh_token) throw new Error(AUTH_TEXT[authLanguage].authFailed);
  const result = await authRequest("/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    body: { refresh_token: session.refresh_token }
  });
  const refreshed = {
    ...result,
    expires_at: Math.floor(Date.now() / 1000) + result.expires_in
  };
  storeSession(refreshed);
  return refreshed;
}

async function validateSession() {
  if (!session) return false;
  if (!navigator.onLine) return true;
  try {
    await authRequest("/auth/v1/user");
    return true;
  } catch (error) {
    try {
      await refreshSession();
      return true;
    } catch (refreshError) {
      return false;
    }
  }
}

function showAuthGate() {
  getElement("authGate").hidden = false;
  getElement("appShell").hidden = true;
}

function showApp() {
  getElement("authGate").hidden = true;
  getElement("appShell").hidden = false;
}

function setMode(mode) {
  authMode = mode;
  const signup = mode === "signup";
  getElement("authSignInTab").classList.toggle("active", !signup);
  getElement("authSignUpTab").classList.toggle("active", signup);
  getElement("authSignInTab").setAttribute("aria-selected", String(!signup));
  getElement("authSignUpTab").setAttribute("aria-selected", String(signup));
  getElement("confirmPasswordGroup").hidden = !signup;
  getElement("authTitle").textContent = signup
    ? AUTH_TEXT[authLanguage].signUpTitle
    : AUTH_TEXT[authLanguage].signInTitle;
  getElement("authSubmit").textContent = signup
    ? AUTH_TEXT[authLanguage].signUpAction
    : AUTH_TEXT[authLanguage].signInAction;
  setAuthMessage("");
}

function setResetMode(reset) {
  getElement("authForm").hidden = reset;
  getElement("authTabs").hidden = reset;
  getElement("authAlternative").hidden = reset;
  getElement("resetForm").hidden = !reset;
  getElement("authTitle").textContent = reset
    ? AUTH_TEXT[authLanguage].resetTitle
    : (authMode === "signup"
      ? AUTH_TEXT[authLanguage].signUpTitle
      : AUTH_TEXT[authLanguage].signInTitle);
  setAuthMessage("");
}

function renderAuthenticatedProfile() {
  if (!profile || !session) return;
  setText("profileEmail", profile.email || session.user.email || "");
  getElement("adminDashboardButton").hidden = profile.role !== "admin";
}

async function completeAuthentication(value) {
  const expiresAt = Math.floor(Date.now() / 1000) + (value.expires_in || 3600);
  storeSession({ ...value, expires_at: expiresAt });
  if (!value.user) {
    value = { ...value, user: await authRequest("/auth/v1/user") };
    storeSession({ ...value, expires_at: expiresAt });
  }
  profile = await fetchProfile();
  if (!profile) profile = { id: value.user.id, email: value.user.email, role: "user", active: true };
  if (!profile.active) {
    clearSession();
    setAuthMessage(AUTH_TEXT[authLanguage].activeRequired, true);
    return;
  }
  storeSession({ ...session, profile });
  renderAuthenticatedProfile();
  if (callbacks.onAuthenticated) await callbacks.onAuthenticated(session, profile);
  showApp();
}

async function signIn(email, password) {
  if (!checkAttemptLimit()) throw new Error(AUTH_TEXT[authLanguage].authFailed);
  const value = await authRequest("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email, password }
  });
  await completeAuthentication(value);
}

async function signUp(email, password) {
  const value = await authRequest("/auth/v1/signup", {
    method: "POST",
    body: { email, password }
  });
  if (!value.access_token) {
    setAuthMessage(AUTH_TEXT[authLanguage].signupSent);
    return;
  }
  await completeAuthentication(value);
}

async function resetPassword(email) {
  await authRequest("/auth/v1/recover", {
    method: "POST",
    body: { email }
  });
  setAuthMessage(AUTH_TEXT[authLanguage].resetSent);
}

function readOAuthCallback() {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const query = new URLSearchParams(window.location.search);
  const params = hash.has("access_token") || hash.has("error") ? hash : query;
  const error = params.get("error_description") || params.get("error");
  const accessToken = params.get("access_token");

  if (!error && !accessToken) return null;

  window.history.replaceState({}, document.title, window.location.pathname);
  if (error) return { error: sanitizeText(error, 220) };

  const expiresIn = Number(params.get("expires_in"));
  return {
    value: {
      access_token: accessToken,
      refresh_token: params.get("refresh_token"),
      expires_in: Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 3600,
      token_type: params.get("token_type") || "bearer"
    }
  };
}

function continueWithGoogle() {
  if (!configured) throw new Error(AUTH_TEXT[authLanguage].setupRequired);
  const callbackUrl = window.location.href.split("#")[0];
  const authorizeUrl = new URL("/auth/v1/authorize", config.supabaseUrl);
  authorizeUrl.searchParams.set("provider", "google");
  authorizeUrl.searchParams.set("redirect_to", callbackUrl);
  window.location.assign(authorizeUrl.toString());
}

async function logout() {
  if (session && navigator.onLine) {
    try {
      await authRequest("/auth/v1/logout", { method: "POST" });
    } catch (error) {
      // Clear local session even if the remote logout fails.
    }
  }
  clearSession();
  showAuthGate();
  setMode("signin");
  setAuthMessage(AUTH_TEXT[authLanguage].signedOut);
  if (callbacks.onUnauthenticated) callbacks.onUnauthenticated();
}

function bindAuthUi() {
  getElement("authSignInTab").addEventListener("click", () => setMode("signin"));
  getElement("authSignUpTab").addEventListener("click", () => setMode("signup"));
  getElement("forgotPassword").addEventListener("click", () => setResetMode(true));
  getElement("backToSignIn").addEventListener("click", () => setResetMode(false));
  getElement("googleSignIn").addEventListener("click", () => {
    try {
      continueWithGoogle();
    } catch (error) {
      setAuthMessage(sanitizeText(error.message || AUTH_TEXT[authLanguage].googleFailed, 220), true);
    }
  });
  getElement("authPasswordToggle").addEventListener("click", () => {
    const input = getElement("authPassword");
    const showing = input.type === "text";
    input.type = showing ? "password" : "text";
    getElement("authPasswordToggle").textContent = showing
      ? AUTH_TEXT[authLanguage].showPassword
      : AUTH_TEXT[authLanguage].hidePassword;
  });

  getElement("authForm").addEventListener("submit", async event => {
    event.preventDefault();
    const email = sanitizeText(getElement("authEmail").value, 254).toLowerCase();
    const password = getElement("authPassword").value;
    if (!isValidEmail(email)) {
      setAuthMessage(AUTH_TEXT[authLanguage].emailInvalid, true);
      return;
    }
    if (!isStrongPassword(password)) {
      setAuthMessage(AUTH_TEXT[authLanguage].passwordWeak, true);
      return;
    }
    if (authMode === "signup") {
      const confirm = getElement("authConfirmPassword").value;
      if (password !== confirm) {
        setAuthMessage(AUTH_TEXT[authLanguage].passwordMismatch, true);
        return;
      }
    }
    try {
      if (authMode === "signup") await signUp(email, password);
      else await signIn(email, password);
    } catch (error) {
      setAuthMessage(sanitizeText(error.message || AUTH_TEXT[authLanguage].authFailed, 220), true);
    }
  });

  getElement("resetForm").addEventListener("submit", async event => {
    event.preventDefault();
    const email = sanitizeText(getElement("resetEmail").value, 254).toLowerCase();
    if (!isValidEmail(email)) {
      setAuthMessage(AUTH_TEXT[authLanguage].emailInvalid, true);
      return;
    }
    try {
      await resetPassword(email);
    } catch (error) {
      setAuthMessage(sanitizeText(error.message || AUTH_TEXT[authLanguage].authFailed, 220), true);
    }
  });

  document.querySelectorAll("[data-auth-lang]").forEach(button => {
    button.addEventListener("click", () => applyAuthLanguage(button.dataset.authLang));
  });

  getElement("logoutButton").addEventListener("click", logout);
  getElement("profileButton").addEventListener("click", () => {
    const menu = getElement("profileMenu");
    menu.hidden = !menu.hidden;
  });
}

async function initialize(options = {}) {
  callbacks = options;
  bindAuthUi();
  applyAuthLanguage(document.documentElement.lang || "om");
  getElement("googleSignIn").disabled = !configured;

  if (!configured) {
    setAuthMessage(AUTH_TEXT[authLanguage].setupRequired, true);
    showAuthGate();
    return false;
  }

  const oauthCallback = readOAuthCallback();
  if (oauthCallback) {
    if (oauthCallback.error) {
      setAuthMessage(oauthCallback.error, true);
      showAuthGate();
      return false;
    }
    try {
      await completeAuthentication(oauthCallback.value);
      return true;
    } catch (error) {
      clearSession();
      setAuthMessage(sanitizeText(error.message || AUTH_TEXT[authLanguage].googleFailed, 220), true);
      showAuthGate();
      return false;
    }
  }

  session = readStoredSession();
  if (!session) {
    showAuthGate();
    if (callbacks.onUnauthenticated) callbacks.onUnauthenticated();
    return false;
  }

  const valid = await validateSession();
  if (!valid) {
    clearSession();
    showAuthGate();
    if (callbacks.onUnauthenticated) callbacks.onUnauthenticated();
    return false;
  }

  if (navigator.onLine) {
    try {
      profile = await fetchProfile();
    } catch (error) {
      clearSession();
      showAuthGate();
      setAuthMessage(sanitizeText(error.message || AUTH_TEXT[authLanguage].authFailed, 220), true);
      if (callbacks.onUnauthenticated) callbacks.onUnauthenticated();
      return false;
    }
  } else {
    profile = session.profile || null;
  }
  if (!profile || !profile.active) {
    clearSession();
    showAuthGate();
    setAuthMessage(AUTH_TEXT[authLanguage].activeRequired, true);
    return false;
  }

  if (callbacks.onAuthenticated) await callbacks.onAuthenticated(session, profile);
  renderAuthenticatedProfile();
  showApp();
  setText("profileEmail", profile.email || session.user.email || "");
  getElement("adminDashboardButton").hidden = profile.role !== "admin";
  return true;
}

function syncProgress(progress) {
  if (!session || !navigator.onLine) return Promise.resolve(false);
  return apiRequest("user_progress", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: {
      user_id: session.user.id,
      bookmarks: progress.bookmarks || [],
      quiz_high_score: progress.quiz_high_score || 0,
      updated_at: new Date().toISOString()
    }
  }).then(() => true).catch(() => false);
}

async function loadProgress() {
  if (!session) return null;
  try {
    const rows = await apiRequest(
      `user_progress?select=bookmarks,quiz_high_score&user_id=eq.${encodeURIComponent(session.user.id)}`
    );
    return rows[0] || null;
  } catch (error) {
    return null;
  }
}

window.TechTermsAuth = {
  initialize,
  apiRequest,
  syncProgress,
  loadProgress,
  logout,
  applyLanguage: applyAuthLanguage,
  getSession: () => session,
  getProfile: () => profile,
  isConfigured: () => configured
};
