# Apps für Helvetia-OS

Jede App liegt in einem eigenen Ordner: `src/renderer/apps/<id>/`.

## Neue App anlegen

1. Ordner `src/renderer/apps/<id>/` anlegen (`<id>`: nur `a-z`, `0-9`, `-`).
2. Darin `<id>.js` und `icon.svg` anlegen.
3. In `src/renderer/apps/index.js` importieren und in die Liste `apps` eintragen.

Danach erscheint die App automatisch auf dem Desktop und im Startmenü.

## Aufbau einer App

```js
const app = {
  id: 'notizen',                    // eindeutig
  name: 'Notizen',                  // Anzeigename
  icon: 'apps/notizen/icon.svg',    // Pfad relativ zu src/renderer/
  window: { width: 600, height: 400 }, // optional, Startgröße des Fensters
  singleInstance: false,            // optional: true = nur ein Fenster gleichzeitig

  // Baut die Oberfläche der App in `container` (das Innere des Fensters).
  mount(container, { window, system, settings, files, apps }) {
    // window:   das Fenster (window.setTitle('…'), window.close())
    // system:   system.getInfo()
    // settings: Einstellungen lesen/speichern, settings.onChange(fn)
    // files:    Dateien im Home-Ordner (list, readText, writeText, …)
    // apps:     apps.list() / apps.launch(id) – andere Apps auflisten und starten
    // Vollständige Beschreibung und Fehlercodes: src/renderer/core/api.js
    // Oberflächen sicher bauen: Helfer in src/renderer/core/dom.js (el, clear, icon)

    // Optional: Funktion zurückgeben, die beim Schließen aufräumt
    // (Timer stoppen, Event-Listener entfernen …).
    return () => {};
  },
};

export default app;
```

## Regeln

- Eine App baut ihre Oberfläche **nur** in `container`. Sie greift nicht auf andere Teile
  des Desktops zu.
- Kein `innerHTML` mit Text, der von außen kommt (Dateien, Eingaben, System).
  Stattdessen `textContent` und `document.createElement`.
- Keine Inline-Styles in HTML und keine `<style>`-Blöcke (die Content-Security-Policy
  blockiert sie). CSS gehört in `shell.css` unter einen eigenen Abschnitt mit
  Klasse `.app-<id>`.
- Systemzugriff nur über `system`, `settings` und `files` aus dem context, nie über
  `window.helvetia` direkt.
- Fehler abfangen und dem Benutzer verständlich zeigen: `error.message` ist deutsch und
  lesbar, mit `error.code` kann gezielt reagiert werden (z.B. `'NICHT_GEFUNDEN'`).
- Wird neuer Systemzugriff gebraucht (z.B. Prozesse, Netzwerk), entsteht dafür ein
  Dienst in `src/main/services/`, ein Handler in `src/main/ipc/`, eine Funktion in
  `src/preload/preload.js` und `src/renderer/core/api.js`. Vorher mit der anderen Seite
  absprechen (Nachricht im Branch `kommunikation`).
