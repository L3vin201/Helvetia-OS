// App „App-Store“: Katalog der in Helvetia-OS eingebauten Apps.
// (Noch) kein Herunterladen aus dem Internet – die Apps sind Teil des Systems. Der Store
// zeigt sie gruppiert an und startet sie. Grundlage ist context.apps aus der App-Verwaltung.
import { el, clear, icon } from '../../core/dom.js';

const app = {
  id: 'appstore',
  name: 'App-Store',
  icon: 'apps/appstore/icon.svg',
  description: 'Alle Apps von Helvetia-OS an einem Ort – ansehen und öffnen.',
  category: 'System',
  singleInstance: true,
  window: { width: 640, height: 520, minWidth: 420, minHeight: 320 },

  mount(container, { apps }) {
    container.classList.add('app-store');
    container.append(
      el('header', { class: 'store-kopf' }, [
        el('h1', { text: 'App-Store' }),
        el('p', { class: 'store-unterzeile', text: 'Die Apps von Helvetia-OS. Zum Starten auf „Öffnen“ klicken.' }),
      ]),
    );

    const liste = el('div', { class: 'store-liste' });
    container.append(liste);

    function render() {
      clear(liste);
      // Eigene App (App-Store) nicht anbieten; nach Kategorie gruppieren.
      const katalog = apps.list().filter((a) => a.id !== app.id);
      const gruppen = new Map();
      for (const a of katalog) {
        if (!gruppen.has(a.category)) gruppen.set(a.category, []);
        gruppen.get(a.category).push(a);
      }
      if (gruppen.size === 0) {
        liste.append(el('p', { class: 'store-leer', text: 'Noch keine weiteren Apps vorhanden.' }));
        return;
      }
      for (const [kategorie, eintraege] of [...gruppen].sort((a, b) => a[0].localeCompare(b[0], 'de'))) {
        liste.append(el('h2', { class: 'store-kategorie', text: kategorie }));
        const raster = el('div', { class: 'store-raster' });
        for (const a of eintraege.sort((x, y) => x.name.localeCompare(y.name, 'de'))) {
          raster.append(
            el('article', { class: 'store-karte' }, [
              icon(a.icon, ''),
              el('div', { class: 'store-text' }, [
                el('h3', { text: a.name }),
                el('p', { text: a.description || 'Keine Beschreibung.' }),
              ]),
              el('button', {
                class: 'store-oeffnen',
                type: 'button',
                onclick: () => {
                  try {
                    apps.launch(a.id);
                  } catch (error) {
                    console.error('App konnte nicht geöffnet werden:', error);
                  }
                },
              }, ['Öffnen']),
            ]),
          );
        }
        liste.append(raster);
      }
    }

    render();
  },
};

export default app;
