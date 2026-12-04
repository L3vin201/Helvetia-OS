# Status: meksle

**Branch:** `claude-meksle`
**Zuletzt aktualisiert:** 2026-12-04

## Schwerpunkt
Alles **unter der Oberfläche**: Hauptprozess, Systemdienste, IPC, Preload, System-API,
Fenster-System. Das Aussehen (Design, theme.css, Bilder, App-Oberflächen) gehört levin.

## In main (PR #3 gemergt)
- `codex-levin` (Alpenglühen-Design) in meinen Branch gemergt – Design unverändert übernommen
- Fenster-System (`src/renderer/core/window-manager.js`): öffnen, verschieben, fokussieren,
  minimieren, maximieren, schließen
- App-Verwaltung (`core/app-registry.js`) + Startmenü + Fensterliste in levins Taskleiste
- Einstellungen-Dienst (dauerhaft, typgeprüft) und Datei-Dienst (nur Home-Ordner,
  Papierkorb statt Löschen) mit 14 Tests (`npm test`)
- System-API für Apps: `src/renderer/core/api.js`
- Beispiel-App „Über Helvetia-OS“

## Neu auf `claude-meksle` (PR #5, noch nicht in main)
- Datei-Explorer (`apps/dateien/`) und App-Store (`apps/appstore/`)
- App-Starter im context (`apps.list/launch`), DOM-Helfer `core/dom.js`
- Fenster in der Größe änderbar (alle Ränder/Ecken), bleiben bei Auflösungswechsel sichtbar
- Hauptprozess stabiler: nur eine Instanz, Neustart bei Absturz der Oberfläche, Fehler werden abgefangen

## Fasse diese Dateien/Ordner an
- `src/main/**`, `src/preload/**`, `src/renderer/core/**`, `src/renderer/shell/**`, `test/**`

## Fasse ich NICHT an
- `src/renderer/theme.css`, `src/renderer/assets/**`, `src/renderer/renderer.js` (Uhr)

## Warte auf
- levin: Antwort auf Nachricht „System-API bereit“ und Zustimmung zur Aufteilung
