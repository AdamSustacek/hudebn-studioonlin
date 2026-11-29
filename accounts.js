/**
 * accounts.js
 * Seznam účtů, které se mohou přihlásit do studia.
 *
 * Hesla tu NEJSOU uložená jako text, ale jako hash (PBKDF2-SHA256, 200 000 kol + sůl).
 * Nový účet vyrobíš na stránce admin.html (Správa účtů) – ta ti vygeneruje hotový řádek,
 * který sem jen vložíš. Odebrání účtu = smazání jeho řádku. Po uložení (Commit) na GitHubu
 * se změna projeví za minutu až dvě.
 *
 * Pravidla: jen jeden administrátor (první účet s role: 'admin'), ostatní jsou 'user'.
 */
(function (App) {
  'use strict';

  App.accounts = [
    { user: 'admin', name: 'Adam', role: 'admin', iter: 200000, salt: 'e8426a86f84134d009d7cce43cbbfdf2', hash: '47100f2a43722e979cafa7973cfc31df4d538ad9a93e5648f281037377d8d206' },
    // další účty vlož sem (každý řádek končí čárkou)
  ];
})(window.App = window.App || {});
