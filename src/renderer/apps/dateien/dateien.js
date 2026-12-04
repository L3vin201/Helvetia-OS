// App „Dateien“: ein einfacher Datei-Explorer für den Home-Ordner.
// Nutzt den Datei-Dienst über die System-API (context.files). Zeigt nie absolute Pfade.
import { el, clear, icon } from '../../core/dom.js';
import { formatSize, formatDate, breadcrumbs } from './formatieren.js';

const HOME_LABEL = 'Persönlicher Ordner';

const app = {
  id: 'dateien',
  name: 'Dateien',
  icon: 'apps/dateien/icon.svg',
  description: 'Ordner und Dateien im persönlichen Ordner durchsuchen, anlegen, umbenennen und löschen.',
  category: 'System',
  window: { width: 760, height: 520, minWidth: 460, minHeight: 320 },

  mount(container, { files, window: win, apps }) {
    container.classList.add('app-dateien');

    const state = { path: '', selected: null, history: [] };

    const crumbBar = el('nav', { class: 'dateien-pfad', 'aria-label': 'Pfad' });
    const message = el('div', { class: 'dateien-meldung', hidden: true, role: 'status' });
    const listHead = el('div', { class: 'dateien-kopf' }, [
      el('span', { text: 'Name' }),
      el('span', { text: 'Größe' }),
      el('span', { text: 'Geändert' }),
    ]);
    const list = el('ul', { class: 'dateien-liste', 'aria-label': 'Inhalt' });

    const backBtn = toolButton('‹', 'Zurück', () => goBack());
    const upBtn = toolButton('↑', 'Übergeordneter Ordner', () => goUp());
    const reloadBtn = toolButton('⟳', 'Aktualisieren', () => render());
    const newFolderBtn = el('button', { class: 'dateien-aktion', type: 'button', onclick: () => createFolder() }, ['Neuer Ordner']);
    const renameBtn = el('button', { class: 'dateien-aktion', type: 'button', disabled: true, onclick: () => renameSelected() }, ['Umbenennen']);
    const trashBtn = el('button', { class: 'dateien-aktion', type: 'button', disabled: true, onclick: () => trashSelected() }, ['In den Papierkorb']);

    const toolbar = el('div', { class: 'dateien-werkzeugleiste' }, [
      backBtn, upBtn, reloadBtn, crumbBar, el('div', { class: 'dateien-abstand' }), newFolderBtn, renameBtn, trashBtn,
    ]);

    container.append(toolbar, message, listHead, list);

    function showError(error) {
      message.hidden = false;
      message.classList.add('ist-fehler');
      message.textContent = error?.message || 'Unbekannter Fehler.';
    }
    function clearMessage() {
      message.hidden = true;
      message.classList.remove('ist-fehler');
      message.textContent = '';
    }

    function setSelection(entry) {
      state.selected = entry;
      renameBtn.disabled = !entry;
      trashBtn.disabled = !entry;
      for (const row of list.children) row.classList.toggle('ist-gewählt', row.dataset.path === entry?.path);
    }

    function navigateTo(path, remember = true) {
      if (remember && path !== state.path) state.history.push(state.path);
      state.path = path;
      render();
    }
    function goUp() {
      const parent = state.path.includes('/') ? state.path.slice(0, state.path.lastIndexOf('/')) : '';
      if (parent !== state.path) navigateTo(parent);
    }
    function goBack() {
      if (state.history.length === 0) return;
      state.path = state.history.pop();
      render();
    }

    function renderCrumbs() {
      clear(crumbBar);
      const crumbs = breadcrumbs(state.path, HOME_LABEL);
      crumbs.forEach((crumb, index) => {
        if (index > 0) crumbBar.append(el('span', { class: 'dateien-pfad-trenner', text: '›' }));
        const last = index === crumbs.length - 1;
        crumbBar.append(
          last
            ? el('span', { class: 'dateien-pfad-teil ist-aktuell', text: crumb.name })
            : el('button', { class: 'dateien-pfad-teil', type: 'button', onclick: () => navigateTo(crumb.path) }, [crumb.name]),
        );
      });
    }

    async function render() {
      clearMessage();
      setSelection(null);
      renderCrumbs();
      upBtn.disabled = state.path === '';
      backBtn.disabled = state.history.length === 0;
      win.setTitle(state.path === '' ? 'Dateien' : `Dateien – ${state.path}`);

      let entries;
      try {
        entries = await files.list(state.path);
      } catch (error) {
        clear(list);
        showError(error);
        return;
      }

      const visible = entries.filter((entry) => !entry.hidden);
      clear(list);
      if (visible.length === 0) {
        list.append(el('li', { class: 'dateien-leer', text: 'Dieser Ordner ist leer.' }));
        return;
      }
      for (const entry of visible) list.append(renderRow(entry));
    }

    function renderRow(entry) {
      const row = el('li', {
        class: `dateien-eintrag ist-${entry.type}`,
        dataset: { path: entry.path },
        tabindex: '0',
        onclick: () => setSelection(entry),
        ondblclick: () => openEntry(entry),
        onkeydown: (event) => {
          if (event.key === 'Enter') openEntry(entry);
        },
      }, [
        el('span', { class: 'dateien-name' }, [
          icon(entry.type === 'folder' ? app.icon : 'apps/dateien/datei.svg', ''),
          el('span', { text: entry.name }),
        ]),
        el('span', { class: 'dateien-groesse', text: entry.type === 'file' ? formatSize(entry.size) : '' }),
        el('span', { class: 'dateien-datum', text: formatDate(entry.modified) }),
      ]);
      return row;
    }

    function openEntry(entry) {
      if (entry.type === 'folder') navigateTo(entry.path);
      else if (entry.type === 'file') openFile(entry);
    }

    async function openFile(entry) {
      try {
        const text = await files.readText(entry.path);
        showViewer(entry.name, text, entry.path);
      } catch (error) {
        if (error.code === 'ZU_GROSS') showError(new Error(`„${entry.name}“ ist zu groß zum Anzeigen (max. 5 MB).`));
        else showError(error);
      }
    }

    function showViewer(name, text, pfad) {
      const overlay = el('div', { class: 'dateien-viewer' }, [
        el('div', { class: 'dateien-viewer-kopf' }, [
          el('span', { class: 'dateien-viewer-titel', text: name }),
          el('button', { class: 'dateien-aktion', type: 'button', onclick: () => { overlay.remove(); apps.launch('editor', pfad); } }, ['Bearbeiten']),
          el('button', { class: 'dateien-viewer-schliessen', type: 'button', 'aria-label': 'Schließen', onclick: () => overlay.remove() }, ['×']),
        ]),
        el('pre', { class: 'dateien-viewer-inhalt', text }),
      ]);
      container.append(overlay);
    }

    async function createFolder() {
      const name = await promptName('Neuer Ordner', 'Name des Ordners:', 'Neuer Ordner');
      if (name == null) return;
      try {
        await files.createFolder(join(state.path, name));
        render();
      } catch (error) {
        showError(error);
      }
    }

    async function renameSelected() {
      const entry = state.selected;
      if (!entry) return;
      const name = await promptName('Umbenennen', 'Neuer Name:', entry.name);
      if (name == null || name === entry.name) return;
      try {
        await files.rename(entry.path, name);
        render();
      } catch (error) {
        showError(error);
      }
    }

    async function trashSelected() {
      const entry = state.selected;
      if (!entry) return;
      const ok = await confirmBar(`„${entry.name}“ in den Papierkorb verschieben?`);
      if (!ok) return;
      try {
        await files.trash(entry.path);
        render();
      } catch (error) {
        showError(error);
      }
    }

    // Kleiner Eingabedialog innerhalb des Fensters (kein window.prompt, das blockiert).
    function promptName(title, label, value) {
      return new Promise((resolve) => {
        const input = el('input', { class: 'dateien-dialog-feld', type: 'text', value, 'aria-label': label });
        const finish = (result) => {
          overlay.remove();
          resolve(result);
        };
        const overlay = el('div', { class: 'dateien-dialog' }, [
          el('form', {
            class: 'dateien-dialog-box',
            onsubmit: (event) => {
              event.preventDefault();
              finish(input.value.trim() || null);
            },
          }, [
            el('h2', { text: title }),
            el('label', { class: 'dateien-dialog-label', text: label }),
            input,
            el('div', { class: 'dateien-dialog-knoepfe' }, [
              el('button', { type: 'button', class: 'dateien-aktion', onclick: () => finish(null) }, ['Abbrechen']),
              el('button', { type: 'submit', class: 'dateien-aktion ist-primär' }, ['OK']),
            ]),
          ]),
        ]);
        overlay.addEventListener('keydown', (event) => {
          if (event.key === 'Escape') finish(null);
        });
        container.append(overlay);
        input.focus();
        input.select();
      });
    }

    function confirmBar(question) {
      return new Promise((resolve) => {
        const finish = (result) => {
          overlay.remove();
          resolve(result);
        };
        const overlay = el('div', { class: 'dateien-dialog' }, [
          el('div', { class: 'dateien-dialog-box' }, [
            el('p', { text: question }),
            el('div', { class: 'dateien-dialog-knoepfe' }, [
              el('button', { type: 'button', class: 'dateien-aktion', onclick: () => finish(false) }, ['Abbrechen']),
              el('button', { type: 'button', class: 'dateien-aktion ist-warnung', onclick: () => finish(true) }, ['In den Papierkorb']),
            ]),
          ]),
        ]);
        overlay.addEventListener('keydown', (event) => {
          if (event.key === 'Escape') finish(false);
        });
        container.append(overlay);
      });
    }

    render();
  },
};

function toolButton(symbol, label, onClick) {
  return el('button', { class: 'dateien-knopf', type: 'button', title: label, 'aria-label': label, onclick: onClick }, [symbol]);
}

function join(dir, name) {
  return dir ? `${dir}/${name}` : name;
}

export default app;
