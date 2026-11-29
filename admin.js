/**
 * admin.js
 * Správa účtů (jen pro administrátora). Stránka neumí zapisovat do souborů – vyrobí
 * hotový řádek pro accounts.js, který admin vloží na GitHubu.
 * Text z účtů se vkládá přes textContent (nikdy innerHTML).
 */
(function (App) {
  'use strict';

  const { $, el, toast } = App.helpers;
  const Auth = App.auth;

  let ui = {};

  function renderList() {
    ui.body.innerHTML = '';
    Auth.listAccounts().forEach((a) => {
      const isAdmin = a.role === 'admin';
      ui.body.appendChild(el('tr', {}, [
        el('td', { text: a.name || '—' }),
        el('td', { text: a.user }),
        el('td', {}, [el('span', { class: 'badge ' + (isAdmin ? 'admin' : ''), text: isAdmin ? 'Administrátor' : 'Uživatel' })])
      ]));
    });
  }

  async function onCreate(event) {
    event.preventDefault();
    ui.result.hidden = true;
    const name = ui.name.value.trim();
    const user = ui.user.value.trim().toLowerCase();
    const password = ui.password.value;

    if (!name || !user || !password) return toast('Vyplň jméno, uživatelské jméno i heslo.', true);
    if (!/^[a-z0-9._-]{3,30}$/.test(user)) return toast('Uživatelské jméno: 3–30 znaků, malá písmena, číslice, tečka, podtržítko, pomlčka.', true);
    const weak = Auth.checkPasswordStrength(password, user);
    if (weak) return toast(weak, true);

    const existing = Auth.findAccount(user);
    if (existing && Auth.roleOf(existing) === 'admin') {
      return toast('Heslo administrátora měň ručně: vyrob nový hash a nahraď jeho řádek – ale roli „admin“ zachovej (viz README).', true);
    }

    ui.create.disabled = true;
    try {
      const entry = await Auth.makeEntry(user, name, password);
      ui.cred.textContent = 'Uživatelské jméno: ' + user + '\nHeslo: ' + password;
      ui.cred.style.whiteSpace = 'pre-wrap';
      ui.line.value = Auth.entryToText(entry);
      ui.result.hidden = false;
      ui.form.reset();
    } catch (error) {
      toast(Auth.errorMessage(error), true);
    } finally {
      ui.create.disabled = false;
    }
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast('Zkopírováno.');
    } catch (e) {
      toast('Kopírování se nepovedlo – označ text a zkopíruj ručně.', true);
    }
  }

  async function init() {
    ui = {
      who: $('#who'), body: $('#users-body'), form: $('#create-form'), name: $('#new-name'),
      user: $('#new-user'), password: $('#new-password'), create: $('#btn-create'),
      result: $('#result-box'), cred: $('#result-cred'), line: $('#result-line')
    };

    const session = await Auth.requireUser({ admin: true });
    ui.who.textContent = session.profile.name + ' (' + session.user.username + ')';
    $('#btn-logout').addEventListener('click', () => Auth.logout('signedout'));
    $('#btn-generate').addEventListener('click', () => { ui.password.value = Auth.generatePassword(); });
    $('#btn-copy-line').addEventListener('click', () => copy(ui.line.value));
    $('#btn-copy-cred').addEventListener('click', () => copy(ui.cred.textContent));
    ui.form.addEventListener('submit', onCreate);
    renderList();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window.App = window.App || {});
