// App „Editor“: einfacher Text-Editor. Erstellt, öffnet, bearbeitet und speichert
// Textdateien im persönlichen Ordner über den Datei-Dienst (context.files).
// Kann mit einem Dateipfad gestartet werden (apps.launch('editor', pfad)).
import { el } from '../../core/dom.js';

const app = {
  id: 'editor',
  name: 'Editor',
  icon: 'apps/editor/icon.svg',
  description: 'Textdateien schreiben und speichern.',
  category: 'System',
  window: { width: 680, height: 520, minWidth: 420, minHeight: 300 },

  mount(container, { files, window: win, launchArg }) {
    container.classList.add('app-editor');

    // Zustand: aktueller Pfad (null = noch nicht gespeichert) und ob es Änderungen gibt.
    const state = { path: null, dirty: false };

    const textarea = el('textarea', {
      class: 'editor-feld',
      spellcheck: 'false',
      'aria-label': 'Textinhalt',
      oninput: () => markDirty(true),
    });

    const info = el('span', { class: 'editor-info' });
    const meldung = el('span', { class: 'editor-meldung', role: 'status' });

    const toolbar = el('div', { class: 'editor-werkzeugleiste' }, [
      el('button', { class: 'editor-aktion', type: 'button', onclick: () => neu() }, ['Neu']),
      el('button', { class: 'editor-aktion', type: 'button', onclick: () => oeffnen() }, ['Öffnen']),
      el('button', { class: 'editor-aktion ist-primär', type: 'button', onclick: () => speichern() }, ['Speichern']),
      el('button', { class: 'editor-aktion', type: 'button', onclick: () => speichernUnter() }, ['Speichern unter']),
      el('div', { class: 'editor-abstand' }),
      info,
      meldung,
    ]);

    container.append(toolbar, textarea);

    function setTitel() {
      const name = state.path ? state.path.split('/').pop() : 'Unbenannt';
      info.textContent = state.path || 'Nicht gespeichert';
      win.setTitle(`${state.dirty ? '• ' : ''}${name} – Editor`);
    }
    function markDirty(value) {
      state.dirty = value;
      setTitel();
    }
    function zeigeMeldung(text, fehler = false) {
      meldung.textContent = text;
      meldung.classList.toggle('ist-fehler', fehler);
      if (text) setTimeout(() => { if (meldung.textContent === text) meldung.textContent = ''; }, 4000);
    }

    function neu() {
      textarea.value = '';
      state.path = null;
      markDirty(false);
      textarea.focus();
    }

    async function ladeDatei(pfad) {
      try {
        textarea.value = await files.readText(pfad);
        state.path = pfad;
        markDirty(false);
        zeigeMeldung('Geöffnet.');
      } catch (error) {
        zeigeMeldung(error.code === 'ZU_GROSS' ? 'Datei zu groß (max. 5 MB).' : error.message, true);
      }
    }

    async function oeffnen() {
      const pfad = await fragePfad('Öffnen', 'Pfad (z.B. Dokumente/notiz.txt):', state.path || '');
      if (pfad) ladeDatei(pfad);
    }

    async function speichern() {
      if (!state.path) return speichernUnter();
      await schreibe(state.path);
    }

    async function speichernUnter() {
      const pfad = await fragePfad('Speichern unter', 'Pfad (z.B. Dokumente/notiz.txt):', state.path || 'notiz.txt');
      if (pfad) await schreibe(pfad);
    }

    async function schreibe(pfad) {
      try {
        await files.writeText(pfad, textarea.value);
        state.path = pfad;
        markDirty(false);
        zeigeMeldung('Gespeichert.');
      } catch (error) {
        zeigeMeldung(error.message, true);
      }
    }

    // Kleiner Pfad-Dialog im Fenster (kein blockierendes window.prompt).
    function fragePfad(titel, label, wert) {
      return new Promise((resolve) => {
        const feld = el('input', { class: 'editor-dialog-feld', type: 'text', value: wert, 'aria-label': label });
        const fertig = (ergebnis) => { overlay.remove(); resolve(ergebnis); };
        const overlay = el('div', { class: 'editor-dialog' }, [
          el('form', { class: 'editor-dialog-box', onsubmit: (e) => { e.preventDefault(); fertig(feld.value.trim() || null); } }, [
            el('h2', { text: titel }),
            el('label', { class: 'editor-dialog-label', text: label }),
            feld,
            el('div', { class: 'editor-dialog-knoepfe' }, [
              el('button', { type: 'button', class: 'editor-aktion', onclick: () => fertig(null) }, ['Abbrechen']),
              el('button', { type: 'submit', class: 'editor-aktion ist-primär' }, ['OK']),
            ]),
          ]),
        ]);
        overlay.addEventListener('keydown', (e) => { if (e.key === 'Escape') fertig(null); });
        container.append(overlay);
        feld.focus();
        feld.select();
      });
    }

    // Tastenkürzel: Strg+S speichert.
    container.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 's') {
        event.preventDefault();
        speichern();
      }
    });

    if (typeof launchArg === 'string' && launchArg) ladeDatei(launchArg);
    else neu();
  },
};

export default app;
