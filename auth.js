/**
 * auth.js
 * Jednoduché přihlášení bez serveru (vhodné pro GitHub Pages).
 *
 * Jak to funguje:
 *  - Účty jsou v souboru accounts.js; hesla jako hash (PBKDF2-SHA256 + sůl).
 *  - Při přihlášení se z hesla spočítá hash a porovná se s tím v accounts.js.
 *  - Přihlášení se pamatuje v prohlížeči (sessionStorage / localStorage).
 *
 * UPOZORNĚNÍ: protože web nemá server, je celé ověření v prohlížeči a soubor accounts.js
 * je veřejný. Silné heslo + 200 000 kol PBKDF2 ztěžují jeho prolomení, ale je to slabší
 * ochrana než skutečný server. Hodí se k tomu, aby se do studia nedostal kdokoli náhodou.
 */
(function (App) {
  'use strict';

  const cfg = App.config.auth;
  const SESSION_KEY = 'ms_session';

  const Auth = { user: null, profile: null };
  const encoder = new TextEncoder();

  /* ------------------------------------------------------------------ hashování */

  const toHex = (buffer) => Array.from(new Uint8Array(buffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
  const fromHex = (hex) => new Uint8Array((hex.match(/.{2}/g) || []).map((h) => parseInt(h, 16)));

  async function derive(password, saltHex, iterations) {
    const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations: iterations },
      key, 256);
    return toHex(bits);
  }

  /** Porovnání bez předčasného ukončení (aby nešlo odhadovat po znacích) */
  function safeEqual(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }

  /* ------------------------------------------------------------------ účty */

  const accounts = () => App.accounts || [];

  Auth.findAccount = function (username) {
    const name = String(username || '').trim().toLowerCase();
    return accounts().find((a) => String(a.user).toLowerCase() === name) || null;
  };

  /** Administrátor je jen jeden: první účet s role 'admin'. Ostatní "admini" se berou jako uživatelé. */
  Auth.roleOf = function (account) {
    if (account.role !== 'admin') return 'user';
    const firstAdmin = accounts().find((a) => a.role === 'admin');
    return firstAdmin === account ? 'admin' : 'user';
  };

  Auth.listAccounts = () => accounts().map((a) => ({ user: a.user, name: a.name, role: Auth.roleOf(a) }));

  /** Vyrobí záznam pro accounts.js (hash z hesla) */
  Auth.makeEntry = async function (username, name, password) {
    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    const iter = cfg.pbkdf2Iterations;
    const hash = await derive(password, salt, iter);
    return { user: username, name: name, role: 'user', iter: iter, salt: salt, hash: hash };
  };

  /** Řádek do accounts.js */
  Auth.entryToText = function (e) {
    return "{ user: '" + e.user + "', name: '" + e.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "', role: '" + e.role +
      "', iter: " + e.iter + ", salt: '" + e.salt + "', hash: '" + e.hash + "' },";
  };

  /* ------------------------------------------------------------------ hlášky */

  Auth.errorMessage = function (err) {
    const map = {
      'auth/invalid-credential': 'Nesprávné uživatelské jméno nebo heslo.',
      'auth/crypto-missing': 'Prohlížeč nepodporuje šifrování. Otevři web přes https:// (např. GitHub Pages) nebo http://localhost.',
      'auth/no-session': 'Přihlášení vypršelo. Přihlas se znovu.'
    };
    const code = err && err.code;
    return map[code] || 'Něco se nepovedlo (' + ((err && err.message) || 'neznámá chyba') + ').';
  };

  function codeError(code) {
    const e = new Error(code);
    e.code = code;
    return e;
  }

  /* ------------------------------------------------------------------ session */

  function readSession() {
    for (const store of [sessionStorage, localStorage]) {
      try {
        const raw = store.getItem(SESSION_KEY);
        if (!raw) continue;
        const s = JSON.parse(raw);
        if (s && s.user && (!s.until || s.until > Date.now())) return s;
        store.removeItem(SESSION_KEY);
      } catch (e) { /* poškozená data ignoruj */ }
    }
    return null;
  }

  function clearSession() {
    try { sessionStorage.removeItem(SESSION_KEY); localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignoruj */ }
  }

  function redirect(page) {
    window.location.replace(page);
    return new Promise(() => {});
  }

  function applyAccount(account) {
    Auth.user = { username: account.user };
    Auth.profile = { name: account.name || account.user, role: Auth.roleOf(account) };
  }

  /** Vrací { user, profile } pro přihlášeného, nebo null */
  Auth.currentAccess = async function () {
    const session = readSession();
    const account = session && Auth.findAccount(session.user);
    if (!account) return null;
    applyAccount(account);
    return { user: Auth.user, profile: Auth.profile };
  };

  /** Přihlášení – vyhodí chybu při špatných údajích */
  Auth.login = async function (username, password, remember) {
    if (!window.crypto || !crypto.subtle) throw codeError('auth/crypto-missing');
    const account = Auth.findAccount(username);
    // I pro neexistující účet se spočítá hash, aby doba odezvy neprozradila, zda účet existuje
    const salt = account ? account.salt : '00000000000000000000000000000000';
    const iter = account ? account.iter : cfg.pbkdf2Iterations;
    const computed = await derive(password, salt, iter);
    if (!account || !safeEqual(computed, account.hash)) throw codeError('auth/invalid-credential');

    const session = { user: account.user, until: remember ? Date.now() + cfg.sessionDays * 86400000 : 0 };
    clearSession();
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
    applyAccount(account);
    return Auth.profile;
  };

  /**
   * Hlídá vstup na stránku.
   * opts.admin = true -> jen administrátor
   * opts.lock = true  -> při nečinnosti zamknout (editor), jinak odhlásit
   */
  Auth.requireUser = async function (opts) {
    opts = opts || {};
    const access = await Auth.currentAccess();
    if (!access) return redirect('login.html');
    if (opts.admin && access.profile.role !== 'admin') return redirect('index.html');
    startIdleWatch(!!opts.lock);
    return access;
  };

  Auth.logout = function (reason) {
    clearSession();
    return redirect('login.html' + (reason ? '?reason=' + reason : ''));
  };

  /** Ověří heslo přihlášeného (odemknutí studia) */
  Auth.verifyPassword = async function (password) {
    const account = Auth.user && Auth.findAccount(Auth.user.username);
    if (!account) throw codeError('auth/no-session');
    const computed = await derive(password, account.salt, account.iter);
    if (!safeEqual(computed, account.hash)) throw codeError('auth/invalid-credential');
  };

  /* ------------------------------------------------------------------ hesla */

  /** Vrací text chyby, nebo prázdný řetězec, když je heslo v pořádku */
  Auth.checkPasswordStrength = function (password, username) {
    if (password.length < cfg.minPasswordLength) return 'Heslo musí mít alespoň ' + cfg.minPasswordLength + ' znaků.';
    if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      return 'Heslo musí obsahovat malé písmeno, velké písmeno a číslici.';
    }
    if (username && username.length > 2 && password.toLowerCase().indexOf(username.toLowerCase()) !== -1) {
      return 'Heslo nesmí obsahovat uživatelské jméno.';
    }
    return '';
  };

  /** Silné náhodné heslo (bez zaměnitelných znaků jako 0/O, 1/l) */
  Auth.generatePassword = function () {
    const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '!@#$%&*?'];
    const all = sets.join('');
    const length = Math.max(cfg.generatedPasswordLength, cfg.minPasswordLength);
    const randomIndex = (max) => {
      const limit = Math.floor(0x100000000 / max) * max; // rovnoměrný výběr bez zkreslení
      const buf = new Uint32Array(1);
      do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
      return buf[0] % max;
    };
    const chars = sets.map((s) => s[randomIndex(s.length)]);
    while (chars.length < length) chars.push(all[randomIndex(all.length)]);
    for (let i = chars.length - 1; i > 0; i--) {
      const j = randomIndex(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
  };

  /* ------------------------------------------------------------------ nečinnost */

  let idleTimer = null;
  let lockOverlay = null;

  function startIdleWatch(lockInstead) {
    const minutes = lockInstead ? cfg.idleLockMinutes : cfg.idleLogoutMinutes;
    if (!minutes) return;
    const onIdle = lockInstead ? showLock : () => Auth.logout('idle');
    const reset = () => {
      if (lockOverlay) return;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(onIdle, minutes * 60000);
    };
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach((ev) =>
      document.addEventListener(ev, reset, { passive: true }));
    reset();
  }

  /** Zamčení: práce zůstane v paměti, pokračovat jde jen po zadání hesla */
  function showLock() {
    if (lockOverlay) return;
    if (App.transport) App.transport.pause();

    const input = document.createElement('input');
    input.type = 'password';
    input.autocomplete = 'current-password';
    input.placeholder = 'Heslo';
    input.className = 'text-input';
    const msg = document.createElement('div');
    msg.className = 'lock-msg';
    const unlock = document.createElement('button');
    unlock.className = 'btn accent';
    unlock.type = 'submit';
    unlock.textContent = 'Odemknout';
    const out = document.createElement('button');
    out.className = 'btn';
    out.type = 'button';
    out.textContent = 'Odhlásit';
    const title = document.createElement('h2');
    title.textContent = 'Studio je zamčené';
    const text = document.createElement('p');
    text.textContent = 'Po delší nečinnosti jsme studio zamkli. Tvoje rozdělaná práce zůstala zachovaná – zadej heslo účtu ' + (Auth.user ? Auth.user.username : '') + '.';
    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    actions.append(out, unlock);
    const form = document.createElement('form');
    form.append(title, text, input, msg, actions);
    const box = document.createElement('div');
    box.className = 'lock-box';
    box.appendChild(form);
    lockOverlay = document.createElement('div');
    lockOverlay.className = 'lock-overlay';
    lockOverlay.appendChild(box);
    document.body.appendChild(lockOverlay);
    input.focus();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      unlock.disabled = true;
      msg.textContent = '';
      try {
        await Auth.verifyPassword(input.value);
        lockOverlay.remove();
        lockOverlay = null;
        document.dispatchEvent(new Event('pointerdown')); // znovu spustí odpočet nečinnosti
      } catch (err) {
        msg.textContent = Auth.errorMessage(err);
        input.value = '';
        input.focus();
      } finally {
        unlock.disabled = false;
      }
    });
    out.addEventListener('click', () => {
      const unsaved = App.store && App.store.hasClips && App.store.hasClips();
      if (!unsaved || window.confirm('Odhlášením přijdeš o rozdělanou práci (neexportovanou). Opravdu odhlásit?')) {
        window.onbeforeunload = null;
        Auth.logout();
      }
    });
  }

  App.auth = Auth;
})(window.App = window.App || {});
