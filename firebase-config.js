/**
 * firebase-config.js
 * Připojení k Firebase projektu. SEM VLOŽ SVOJE ÚDAJE (viz README.md, krok 4).
 *
 * Firebase Console -> ⚙ Nastavení projektu -> Obecné -> Vaše aplikace -> Webová aplikace -> "Konfigurace SDK".
 *
 * Poznámka: tyhle hodnoty NEJSOU tajné (Firebase je počítá s tím, že jsou ve webu viditelné).
 * Zabezpečení zajišťují pravidla Firestore (firebase/firestore.rules) a omezení API klíče na tvoji doménu
 * (README, krok 6) – ne skrývání těchto údajů.
 */
(function (App) {
  'use strict';

  App.firebaseConfig = {
    apiKey: 'VLOZ_SEM_API_KEY',
    authDomain: 'VLOZ_SEM_PROJECT_ID.firebaseapp.com',
    projectId: 'VLOZ_SEM_PROJECT_ID',
    storageBucket: 'VLOZ_SEM_PROJECT_ID.appspot.com',
    messagingSenderId: 'VLOZ_SEM_SENDER_ID',
    appId: 'VLOZ_SEM_APP_ID'
  };
})(window.App = window.App || {});
