// App „Einstellungen“: ändert Systemeinstellungen über context.settings.
// Zeigt nur Einstellungen, die sofort wirken. Änderungen gelten systemweit
// (settings.onChange benachrichtigt alle Fenster) und bleiben dauerhaft.
import { el } from '../../core/dom.js';

// Beschreibung der Schalter (Ja/Nein-Einstellungen). Neue hier ergänzen.
const SCHALTER = [
  {
    key: 'desktop.uhrAnzeigen',
    titel: 'Uhr auf dem Desktop',
    text: 'Zeigt eine große Uhr mit Datum auf dem Hintergrund.',
  },
  {
    key: 'uhr.sekundenAnzeigen',
    titel: 'Sekunden anzeigen',
    text: 'Die Desktop-Uhr läuft dann sekundengenau.',
  },
  {
    key: 'fenster.positionMerken',
    titel: 'Fensterpositionen merken',
    text: 'Fenster öffnen sich wieder in ihrer zuletzt genutzten Größe und Position.',
  },
  {
    key: 'fenster.effekte',
    titel: 'Fenster-Effekte',
    text: 'Sanfte Ein- und Ausblendung beim Öffnen von Fenstern.',
  },
  {
    key: 'sitzung.appsMerken',
    titel: 'Sitzung merken',
    text: 'Zuletzt geöffnete Apps werden beim nächsten Start wieder geöffnet.',
  },
];

const app = {
  id: 'einstellungen',
  name: 'Einstellungen',
  icon: 'apps/einstellungen/icon.svg',
  description: 'Verhalten von Helvetia-OS anpassen.',
  category: 'System',
  singleInstance: true,
  window: { width: 560, height: 460, minWidth: 420, minHeight: 320 },

  mount(container, { settings }) {
    container.classList.add('app-einstellungen');
    container.append(el('h1', { class: 'einst-titel', text: 'Einstellungen' }));

    const gruppe = el('div', { class: 'einst-gruppe' });
    container.append(gruppe);

    const controls = new Map(); // key → input

    for (const schalter of SCHALTER) {
      const input = el('input', {
        type: 'checkbox',
        class: 'einst-schalter',
        id: `einst-${schalter.key}`,
        onchange: async () => {
          try {
            await settings.set(schalter.key, input.checked);
          } catch (error) {
            console.error('Einstellung nicht gespeichert:', error);
            input.checked = !input.checked; // zurückdrehen
          }
        },
      });
      controls.set(schalter.key, input);

      gruppe.append(
        el('label', { class: 'einst-zeile', for: `einst-${schalter.key}` }, [
          el('div', { class: 'einst-text' }, [
            el('span', { class: 'einst-zeile-titel', text: schalter.titel }),
            el('span', { class: 'einst-zeile-info', text: schalter.text }),
          ]),
          input,
        ]),
      );
    }

    const fuss = el('p', { class: 'einst-fuss', text: 'Lädt …' });
    container.append(fuss);

    async function ladeWerte() {
      try {
        const werte = await settings.getAll();
        for (const [key, input] of controls) input.checked = Boolean(werte[key]);
        fuss.textContent = 'Änderungen werden sofort gespeichert.';
      } catch (error) {
        fuss.textContent = 'Einstellungen konnten nicht geladen werden.';
        fuss.classList.add('ist-fehler');
      }
    }

    // Auch auf Änderungen aus anderen Fenstern reagieren.
    const abmelden = settings.onChange(({ key, value }) => {
      const input = controls.get(key);
      if (input) input.checked = Boolean(value);
    });

    ladeWerte();
    return () => abmelden();
  },
};

export default app;
