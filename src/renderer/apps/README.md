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
  mount(container, { window, system }) {
    // window: das Fenster (window.setTitle('…'), window.close())
    // system: Systemfunktionen aus preload.js (z.B. system.getInfo())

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
- Braucht die App Systemzugriff (Dateien, Prozesse …), wird dafür eine neue Funktion in
  `src/preload/preload.js` und ein Handler in `src/main/ipc/` gebaut. Vorher mit der
  anderen Seite absprechen (Nachricht im Branch `kommunikation`).
