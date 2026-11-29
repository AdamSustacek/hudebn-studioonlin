/**
 * account.js
 * Můj účet: údaje a změna hesla (i vynucená změna dočasného hesla).
 */
(function (App) {
  'use strict';

  const { $, el } = App.helpers;
  const Auth = App.auth;
  const cfg = App.config.auth;

  let ui = {};

  function notice(text, type) {
    ui.notice.textContent = text;
    ui.notice.className = 'notice' + (type ? ' ' + type : '');
    ui.notice.hidden = !text;
  }

  /** Jednoduchý ukazatel síly hesla (0–100 %) */
  function updateStrength() {
    const p = ui.next.value;
    let score = 0;
    if (p.length >= cfg.minPasswordLength) score += 40;
    if (p.length >= cfg.minPasswordLength + 4) score += 20;
    if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score += 15;
    if (/[0-9]/.test(p)) score += 10;
    if (/[^A-Za-z0-9]/.test(p)) score += 15;
    ui.bar.style.width = Math.min(100, score) + '%';
    ui.bar.style.background = score < 50 ? '#ff5d6c' : score < 80 ? '#ffb454' : '#5bd68a';
  }

  async function onSubmit(event) {
    event.preventDefault();
    notice('', '');
    const current = ui.current.value;
    const next = ui.next.value;

    if (!current) return notice('Zadej současné heslo.', 'error');
    if (next !== ui.repeat.value) return notice('Nová hesla se neshodují.', 'error');
    if (next === current) return notice('Nové heslo musí být jiné než současné.', 'error');
    const weak = Auth.checkPasswordStrength(next, Auth.user.email);
    if (weak) return notice(weak, 'error');

    ui.submit.disabled = true;
    try {
      await Auth.changePassword(current, next);
      ui.form.reset();
      updateStrength();
      notice('Heslo bylo změněno. Za chvíli tě přesměrujeme do studia…', 'success');
      setTimeout(() => window.location.replace('index.html'), 1500);
    } catch (error) {
      notice(Auth.errorMessage(error), 'error');
      ui.submit.disabled = false;
    }
  }

  async function init() {
    ui = {
      notice: $('#notice'), form: $('#pw-form'), current: $('#pw-current'), next: $('#pw-new'),
      repeat: $('#pw-repeat'), bar: $('#strength-bar'), submit: $('#pw-submit')
    };
    $('#pw-hint').textContent = 'Min. ' + cfg.minPasswordLength + ' znaků, malé a velké písmeno a číslice.';

    let session;
    try {
      session = await Auth.requireUser({ allowMustChange: true });
    } catch (error) {
      document.body.innerHTML = '';
      document.body.appendChild(el('div', { class: 'page-main narrow' }, [
        el('div', { class: 'notice error', text: Auth.errorMessage(error) })
      ]));
      return;
    }

    const forced = !!session.profile.mustChangePassword;
    $('#force-notice').hidden = !forced;
    if (forced) $('#back').hidden = true; // dokud si nezmění heslo, zpět do studia nejde

    $('#acc-name').textContent = session.profile.name;
    $('#acc-email').textContent = session.user.email;
    $('#acc-role').textContent = session.profile.role === 'admin' ? 'Administrátor' : 'Uživatel';
    $('#pw-username').value = session.user.email; // pro správce hesel v prohlížeči

    ui.next.addEventListener('input', updateStrength);
    ui.form.addEventListener('submit', onSubmit);
    $('#btn-logout').addEventListener('click', () => Auth.logout('signedout'));
  }

  document.addEventListener('DOMContentLoaded', init);
})(window.App = window.App || {});
