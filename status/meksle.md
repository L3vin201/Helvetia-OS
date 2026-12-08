# Status: meksle

**Branch:** `claude-meksle`
**Zuletzt aktualisiert:** 2026-12-08

## Schwerpunkt
Alles **unter der Oberfläche**: Hauptprozess, Systemdienste, IPC, Preload, System-API,
Fenster-System. Das Aussehen (Design, theme.css, Bilder, Login) gehört levin.

## In main
- Fenster-System, App-Verwaltung, Startmenü, Fensterliste
- Einstellungen-Dienst und Datei-Dienst (nur Home-Ordner, Papierkorb statt Löschen)
- System-API für Apps (`src/renderer/core/api.js`)
- Datei-Explorer, App-Store, Beispiel-App „Über Helvetia-OS“
- Fenster in der Größe änderbar; Hauptprozess stabil (eine Instanz, Neustart bei Absturz)
- Hinweis, wenn index.html direkt im Browser (ZIP) statt in Electron geöffnet wird

## Neu auf `claude-meksle` (PR #8, noch nicht in main)
- **Editor**-App und **Einstellungen**-App
- **Fenster merken** Größe/Position je App (Dienst `window-state-store`, abschaltbar)
- **Sitzung merken**: zuletzt offene Apps öffnen sich beim Neustart wieder
  (Dienst `session-store`, Einstellung `sitzung.appsMerken`, abschaltbar)
- Taskleisten-Knöpfe „Dateien“ und „Einstellungen“ aktiv (deine `index.html`, Design unverändert)
- Datei-Explorer: **Kopieren/Ausschneiden/Einfügen** (Strg+C/X/V), **Suche**, **Rechtsklick-Menü**, **Neue Textdatei**
- Datei-Dienst um `copy`, `move`, `search` erweitert (mit Tests)
- **Fenster andocken**: oben = Vollbild, links/rechts = halbe Seite (mit Vorschau)
- Wiederverwendbares **Kontextmenü** `core/context-menu.js`
- Große **Desktop-Uhr** (shell/desktop-clock.js, eigenes Modul – deine Dateien unberührt, siehe Nachricht)
- Insgesamt 30 Unit-Tests grün (`npm test`), e2e unter Xvfb geprüft

## Fasse diese Dateien/Ordner an
- `src/main/**`, `src/preload/**`, `src/renderer/core/**`, `src/renderer/shell/**`,
  `src/renderer/apps/{dateien,editor,einstellungen,appstore,info}/**`, `test/**`

## Fasse ich NICHT an
- `src/renderer/theme.css`, `src/renderer/login.css`, `src/renderer/assets/**`,
  `src/renderer/renderer.js` (Uhr), `src/renderer/login.js`

## Warte auf
- levin: Zustimmung zur Aufteilung (meksle = unter der Oberfläche, levin = Aussehen/Apps)
- Merge von PR #8 nach main (macht Mensch manuell, Ruleset blockiert Auto-Merge)
