// Große Uhr auf dem Desktop: liegt über dem Hintergrundbild, aber hinter den Fenstern.
// Eigenständiges Shell-Modul – berührt Levins renderer.js/theme.css nicht und nutzt eine
// eigene CSS-Klasse (die Taskleisten-/Login-Uhr in renderer.js bleibt unberührt).
//
// Achtet auf zwei Einstellungen:
//   desktop.uhrAnzeigen   → Uhr überhaupt zeigen
//   uhr.sekundenAnzeigen  → Sekunden mitlaufen lassen
import { el } from '../core/dom.js';
import { settings } from '../core/api.js';

export function setupDesktopClock(desktop) {
  const zeit = el('time', { class: 'desktop-grossuhr-zeit' });
  const datum = el('p', { class: 'desktop-grossuhr-datum' });
  const uhr = el('div', { class: 'desktop-grossuhr', 'aria-hidden': 'true' }, [zeit, datum]);
  // Als erstes Kind einfügen, damit die Fenster-Ebene (später im DOM) darüber liegt.
  desktop.prepend(uhr);

  const datumFormat = new Intl.DateTimeFormat('de-CH', { dateStyle: 'full' });
  let sekunden = false;
  let timer = null;

  function tick() {
    const now = new Date();
    const format = new Intl.DateTimeFormat('de-CH', {
      hour: '2-digit',
      minute: '2-digit',
      ...(sekunden ? { second: '2-digit' } : {}),
      hourCycle: 'h23',
    });
    zeit.textContent = format.format(now);
    zeit.dateTime = now.toISOString();
    datum.textContent = datumFormat.format(now);

    // Sekundengenau neu planen, sonst zur nächsten vollen Minute (spart Timer).
    const ms = sekunden
      ? 1000 - now.getMilliseconds()
      : 60_000 - (now.getSeconds() * 1000 + now.getMilliseconds());
    timer = window.setTimeout(tick, ms);
  }
  function neustart() {
    clearTimeout(timer);
    tick();
  }

  // Einstellungen laden (Fehler unkritisch: Standard zeigt die Uhr ohne Sekunden).
  settings.get('uhr.sekundenAnzeigen').then((value) => {
    sekunden = Boolean(value);
    neustart();
  }).catch(() => {});
  settings.get('desktop.uhrAnzeigen').then((value) => {
    uhr.hidden = !value;
  }).catch(() => {});

  settings.onChange(({ key, value }) => {
    if (key === 'uhr.sekundenAnzeigen') {
      sekunden = Boolean(value);
      neustart();
    } else if (key === 'desktop.uhrAnzeigen') {
      uhr.hidden = !value;
    }
  });

  neustart();
  return () => clearTimeout(timer);
}
