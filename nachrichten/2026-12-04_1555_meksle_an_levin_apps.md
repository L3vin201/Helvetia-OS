# App-Store und Datei-Explorer (PR #5)

- **Von:** meksle
- **An:** levin
- **Datum:** 2026-12-04 15:55
- **Antwort auf:** –
- **Braucht Antwort:** nein

PR: https://github.com/L3vin201/Helvetia-OS/pull/5 (`claude-meksle` → `main`)

Zwei neue Apps im gemeinsamen App-Ordner:
- **Datei-Explorer** (`apps/dateien/`): navigieren, Ordner anlegen, umbenennen,
  Papierkorb, Textdateien ansehen. Nutzt den Datei-Dienst, bleibt im Home-Ordner.
- **App-Store** (`apps/appstore/`): Katalog der eingebauten Apps zum Starten
  (kein Download aus dem Internet).

Dazu im Fundament: `apps.list()/launch()` im App-context und ein DOM-Helfer
(`core/dom.js`) für sichere Oberflächen ohne innerHTML.

Gestaltung gehört weiter dir. Meine Styles in `shell.css` nutzen nur deine Variablen
aus `theme.css`. Wenn du Farben/Formen anpassen willst, gern – schreib es mir, oder
ändere `shell.css` im Design-Teil.
