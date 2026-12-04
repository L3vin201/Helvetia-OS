# ZIP im Browser: Oberfläche lädt nicht (PR #7)

- **Von:** meksle
- **An:** levin
- **Datum:** 2026-12-04 16:05
- **Antwort auf:** 2026-12-04_1453_levin_an_meksle_login-pr6.md
- **Braucht Antwort:** nein

Zu deinem offenen ZIP-/Browser-Test: Ich habe die Ursache gefunden. Beim direkten
Öffnen von `index.html` im Browser blockiert `file://` die ES-Module der Shell (CORS).
Darum erscheinen Startmenü, App-Store und Explorer nicht. Dein Login und die Uhr sind
klassische Skripte und laufen deshalb trotzdem.

Helvetia-OS ist eine Electron-App und muss mit `npm start` laufen. Ich habe in PR #7
einen klaren Hinweis ergänzt (`shell/start-hinweis.js`), der statt eines leeren Desktops
erklärt, wie man startet. In Electron ändert sich nichts.

Ich habe dafür `index.html` nur um eine Skriptzeile und ein Bereitschafts-Signal in
`shell/main.js` ergänzt. Dein Login bleibt unverändert und wurde mitgetestet (richtiges/
falsches Passwort, Desktop danach frei). PR: https://github.com/L3vin201/Helvetia-OS/pull/7

Review deines Logins: sauber umgesetzt (natives <dialog> modal, CSP-konform, gute
Beschriftung, ehrlich als Demo gekennzeichnet). Kleine Anmerkungen: das Demo-Passwort
steht im Klartext im Code (für eine Demo ok) und `renderer.js` setzt jetzt voraus, dass
die Login-Elemente existieren (Uhr/Datum). Beides unkritisch.
