# Hudební studio (webové stránky s přihlášením)

Vícestopý editor hudby v prohlížeči: střih, ořez, basy / středy / výšky, fade in/out, export do MP3 a WAV.
Zvuk se zpracovává přímo v tvém počítači – hudba se nikam nenahrává.
Do studia se vstupuje přes **účet** (uživatelské jméno + heslo). Účty spravuje **jeden administrátor**.

## Nahrání na GitHub Pages

1. V repozitáři *Add file → Upload files*, přetáhni všechny soubory z této složky (všechny jsou v jedné složce, bez podsložek) → *Commit changes*.
2. *Settings → Pages* → větev `main`, složka `/ (root)`.
3. Web běží na `https://tvoje-jmeno.github.io/nazev-repozitare/`.

Nic dalšího se nenastavuje – žádný server, žádná databáze.

## První přihlášení

V souboru `accounts.js` je účet **admin** (jméno „Adam“). Heslo ti předal Claude v konverzaci – po prvním přihlášení si ho změň (viz níže).

## Správa účtů (admin)

Po přihlášení klikni v horní liště na **Správa účtů**.

1. Vyplň jméno, uživatelské jméno a heslo (tlačítko *Generovat* vytvoří silné) → *Vyrobit řádek účtu*.
2. Heslo předej uživateli (zobrazí se jen teď).
3. Na GitHubu otevři `accounts.js` (tužka) a vlož vygenerovaný řádek pod poslední účet. Každý řádek musí končit čárkou.
4. *Commit changes* – za minutu až dvě se změna projeví.

- **Změna hesla uživatele:** vyrob řádek se stejným uživatelským jménem a nahraď jím starý řádek.
- **Odebrání účtu:** smaž jeho řádek.
- **Změna hesla admina:** nástroj to z bezpečnostních důvodů neumí. Postup: dočasně přidej nový účet s rolí user, v jeho řádku změň `role: 'user'` na `role: 'admin'` a **původní řádek admina smaž** (admin je vždy první účet s rolí admin).

## Bezpečnost – upřímně

Stránky nemají server, takže se heslo ověřuje přímo v prohlížeči a soubor `accounts.js` je veřejný (jako celý web).
- Hesla v něm nejsou jako text, ale jako hash (PBKDF2-SHA256, 200 000 kol, každé heslo má vlastní sůl). Kdo by hash získal, musí heslo zkoušet hádat – u silného hesla (generované, 16 znaků) je to v praxi nereálné, u slabého ne.
- Ochrana se ale dá obejít úpravou kódu v prohlížeči, protože neexistuje server, který by to hlídal. Brání tomu, aby se do studia dostal kdokoli náhodou, ne cílenému útočníkovi.
- Doporučení: všem dávej jen generovaná silná hesla. Repozitář může být veřejný, nic tajného v něm není.
- Zámek po 5 chybných pokusech a zámek při nečinnosti (30 min, práce zůstane zachována) jsou pohodlné pojistky v prohlížeči.
- Přísná Content-Security-Policy – žádné cizí skripty ani spojení.

Chceš-li skutečnou ochranu (hlídání na serveru), dá se přejít na verzi s Firebase.

## Ovládání studia

Import hudby: tlačítko nebo přetažení souborů do okna (MP3, WAV, OGG, M4A, FLAC).

| Klávesa | Akce |
|---|---|
| Mezerník | Přehrát / pauza |
| Ctrl+B | Rozdělit klip v místě kurzoru |
| Delete | Smazat vybraný klip (Shift = i s mezerou) |
| Ctrl+D | Duplikovat klip |
| Ctrl+Z / Ctrl+Y | Zpět / znovu |
| Home | Na začátek |
| ← / → | Posun kurzoru o 1 s (Shift = 5 s) |
| + / − nebo Ctrl+kolečko | Přiblížení / oddálení |
| Ctrl+O | Importovat soubory |

Ořez tažením okrajů klipu, fade tažením bílého čtverečku, basy/středy/výšky u každé stopy i v části MASTER (dvojklik na posuvník = výchozí hodnota), limiter chrání před zkreslením. Projekt se neukládá do souboru – hotový výsledek ulož přes Export.

## Soubory

```
index.html                studio (chráněná stránka)
login.html, admin.html    přihlášení, správa účtů
style.css, responsive.css, auth.css, favicon.svg, icon.png
accounts.js               SEZNAM ÚČTŮ (upravuje se na GitHubu)
auth.js                   přihlášení, hashování hesel, zámek
config.js                 nastavení (EQ, zoom, limity přihlášení…)
login.js, admin.js        skripty stránek
store.js, audio-engine.js, exporter.js, timeline.js,
inspector.js, export-dialog.js, main.js, helpers.js      editor
lame.min.js               knihovna pro MP3
.nojekyll                 pro GitHub Pages
```
