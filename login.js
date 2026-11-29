/**
 * login.js
 * Přihlašovací stránka: formulář, zámek po opakovaných chybách.
 */
(function (App) {
  'use strict';

  const { $ } = App.helpers;
  const Auth = App.auth;
  const cfg = App.config.auth;

  const GUARD_KEY = 'ms_login_guard';
  let countdownTimer = null;

  const ui = {
    form: $('#login-form'), username: $('#username'), password: $('#password'),
    remember: $('#remember'), submit: $('#submit'), toggle: $('#toggle-pw'), notice: $('#notice')
  };

  function notice(text, type) {
    ui.notice.textContent = text;
    ui.notice.className = 'notice' + (type ? ' ' + type : '');
    ui.notice.hidden = !text;
  }

  /* Zámek po chybných pokusech (pomocná brzda v prohlížeči) */

  function readGuard() {
    try { return JSON.parse(localStorage.getItem(GUARD_KEY)) || { fails: 0, until: 0 }; } catch (e) { return { fails: 0, until: 0 }; }
  }
  function writeGuard(g) {
    try { localStorage.setItem(GUARD_KEY, JSON.stringify(g)); } catch (e) { /* ignoruj */ }
  }

  function registerFail() {
    const g = readGuard();
    g.fails += 1;
    if (g.fails >= cfg.lockoutAfterFails) {
      const step = g.fails - cfg.lockoutAfterFails;
      g.until = Date.now() + Math.min(900, cfg.lockoutBaseSeconds * Math.pow(2, step)) * 1000;
    }
    writeGuard(g);
  }

  const lockRemaining = () => Math.max(0, Math.ceil((readGuard().until - Date.now()) / 1000));

  function tickLock() {
    const left = lockRemaining();
    if (left > 0) {
      ui.submit.disabled = true;
      notice('Příliš mnoho chybných pokusů. Zkus to znovu za ' + left + ' s.', 'warn');
      countdownTimer = setTimeout(tickLock, 1000);
    } else {
      ui.submit.disabled = false;
      if (countdownTimer) { notice('', ''); countdownTimer = null; }
    }
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (lockRemaining() > 0) return tickLock();

    const username = ui.username.value.trim();
    const password = ui.password.value;
    if (!username || !password) return notice('Vyplň uživatelské jméno i heslo.', 'error');

    ui.submit.disabled = true;
    notice('', '');
    try {
      await Auth.login(username, password, ui.remember.checked);
      writeGuard({ fails: 0, until: 0 });
      window.location.replace('index.html');
    } catch (error) {
      if (error && error.code === 'auth/invalid-credential') registerFail();
      ui.password.value = '';
      notice(Auth.errorMessage(error), 'error');
      ui.submit.disabled = false;
      if (lockRemaining() > 0) tickLock();
    }
  }

  async function init() {
    ui.form.addEventListener('submit', onSubmit);
    ui.toggle.addEventListener('click', () => {
      const show = ui.password.type === 'password';
      ui.password.type = show ? 'text' : 'password';
      ui.toggle.textContent = show ? 'Skrýt' : 'Zobrazit';
    });

    const reason = new URLSearchParams(window.location.search).get('reason');
    const reasons = {
      idle: 'Byl jsi odhlášen z důvodu nečinnosti.',
      signedout: 'Byl jsi odhlášen.'
    };
    if (reasons[reason]) notice(reasons[reason], '');

    if (!reasons[reason] && (await Auth.currentAccess())) {
      window.location.replace('index.html');
      return;
    }
    if (lockRemaining() > 0) tickLock();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window.App = window.App || {});
