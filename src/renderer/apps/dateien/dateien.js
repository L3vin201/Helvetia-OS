// App „Dateien“: ein einfacher Datei-Explorer für den Home-Ordner.
// Nutzt den Datei-Dienst über die System-API (context.files). Zeigt nie absolute Pfade.
import { el, clear, icon } from '../../core/dom.js';
import { openContextMenu, closeContextMenu } from '../../core/context-menu.js';
import { formatSize, formatDate, breadcrumbs } from './formatieren.js';

const HOME_LABEL = 'Persönlicher Ordner';

const app = {
  id: 'dateien',
  name: 'Dateien',
  icon: 'apps/dateien/icon.svg',
  description: 'Ordner und Dateien im persönlichen Ordner durchsuchen, anlegen, kopieren, verschieben, umbenennen und löschen.',
  category: 'System',
  window: { width: 760, height: 520, minWidth: 460, minHeight: 320 },

  mount(container, { files, window: win, apps }) {
    container.classList.add('app-dateien');

    // clipboard: null oder { entry, mode: 'copy' | 'cut' } – gemerkt zum Einfügen.
    // search: aktueller Suchtext ('' = normale Ordneransicht).
    const state = { path: '', selected: null, history: [], clipboard: null, search: '' };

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
    const reloadBtn = toolButton('⟳', 'Aktualisieren', () => refresh());
    const newFolderBtn = el('button', { class: 'dateien-aktion', type: 'button', onclick: () => createFolder() }, ['Neuer Ordner']);
    const newFileBtn = el('button', { class: 'dateien-aktion', type: 'button', onclick: () => createTextFile() }, ['Neue Datei']);
    const copyBtn = el('button', { class: 'dateien-aktion', type: 'button', disabled: true, onclick: () => clipSelected('copy') }, ['Kopieren']);
    const cutBtn = el('button', { class: 'dateien-aktion', type: 'button', disabled: true, onclick: () => clipSelected('cut') }, ['Ausschneiden']);
    const pasteBtn = el('button', { class: 'dateien-aktion', type: 'button', disabled: true, onclick: () => pasteHere() }, ['Einfügen']);
    const renameBtn = el('button', { class: 'dateien-aktion', type: 'button', disabled: true, onclick: () => renameSelected() }, ['Umbenennen']);
    const trashBtn = el('button', { class: 'dateien-aktion', type: 'button', disabled: true, title: 'In den Papierkorb', onclick: () => trashSelected() }, ['Papierkorb']);

    const toolbar = el('div', { class: 'dateien-werkzeugleiste' }, [
      backBtn, upBtn, reloadBtn, crumbBar,
      newFolderBtn, newFileBtn, copyBtn, cutBtn, pasteBtn, renameBtn, trashBtn,
    ]);

    const searchInput = el('input', {
      class: 'dateien-suchfeld', type: 'search', placeholder: 'Im aktuellen Ordner suchen …', 'aria-label': 'Suchen',
      oninput: () => scheduleSearch(searchInput.value),
      onkeydown: (event) => { if (event.key === 'Escape') { searchInput.value = ''; applySearch(''); } },
    });
    const searchHint = el('span', { class: 'dateien-such-hinweis' });
    const searchBar = el('div', { class: 'dateien-suche' }, [searchInput, searchHint]);

    container.append(toolbar, searchBar, message, listHead, list);

    let searchTimer = null;
    function scheduleSearch(value) {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => applySearch(value), 250);
    }
    function applySearch(value) {
      state.search = value.trim();
      refresh();
    }
    // Nach Aktionen in der passenden Ansicht neu aufbauen (Suche oder Ordner).
    function refresh() {
      return state.search ? runSearch() : render();
    }

    // Tastenkürzel nur innerhalb der Liste (damit Textauswahl im Betrachter frei bleibt).
    list.addEventListener('keydown', (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      const key = event.key.toLowerCase();
      if (key === 'c' && state.selected) { event.preventDefault(); clipSelected('copy'); }
      else if (key === 'x' && state.selected) { event.preventDefault(); clipSelected('cut'); }
      else if (key === 'v' && state.clipboard) { event.preventDefault(); pasteHere(); }
    });

    // Rechtsklick auf freie Fläche (nicht auf einen Eintrag): Menü für den Ordner.
    list.addEventListener('contextmenu', (event) => {
      if (event.target.closest('.dateien-eintrag')) return; // Eintrag hat sein eigenes Menü
      event.preventDefault();
      setSelection(null);
      openOrdnerMenu(event.clientX, event.clientY);
    });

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
      copyBtn.disabled = !entry;
      cutBtn.disabled = !entry;
      for (const row of list.children) row.classList.toggle('ist-gewählt', row.dataset.path === entry?.path);
    }

    // „Einfügen“ ist möglich, sobald etwas in der Zwischenablage liegt.
    function updatePaste() {
      const clip = state.clipboard;
      pasteBtn.disabled = !clip;
      pasteBtn.title = clip ? `„${clip.entry.name}“ hier einfügen` : '';
    }

    function clipSelected(mode) {
      if (!state.selected) return;
      state.clipboard = { entry: state.selected, mode };
      updatePaste();
      // Ausgeschnittene Einträge im aktuellen Ordner blasser zeigen.
      for (const row of list.children) {
        row.classList.toggle('ist-ausgeschnitten', mode === 'cut' && row.dataset.path === state.selected.path);
      }
    }

    async function pasteHere() {
      const clip = state.clipboard;
      if (!clip) return;
      try {
        if (clip.mode === 'cut') {
          await files.move(clip.entry.path, state.path);
          state.clipboard = null; // Verschieben nur einmal.
          updatePaste();
        } else {
          await files.copy(clip.entry.path, state.path);
        }
        refresh();
      } catch (error) {
        if (error.code === 'EXISTIERT_BEREITS') {
          showError(new Error(`„${clip.entry.name}“ gibt es in diesem Ordner schon.`));
        } else if (error.code === 'UNGUELTIGER_PFAD') {
          showError(new Error('Ein Ordner lässt sich nicht in sich selbst einfügen.'));
        } else {
          showError(error);
        }
      }
    }

    function navigateTo(path, remember = true) {
      if (remember && path !== state.path) state.history.push(state.path);
      state.path = path;
      // Beim Wechsel des Ordners die Suche beenden.
      state.search = '';
      searchInput.value = '';
      render();
    }
    function goUp() {
      const parent = state.path.includes('/') ? state.path.slice(0, state.path.lastIndexOf('/')) : '';
      if (parent !== state.path) navigateTo(parent);
    }
    function goBack() {
      if (state.history.length === 0) return;
      state.path = state.history.pop();
      state.search = '';
      searchInput.value = '';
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

    // Kontextmenü für einen Eintrag (Rechtsklick auf eine Zeile).
    function openEntryMenu(x, y, entry) {
      openContextMenu(x, y, [
        { label: 'Öffnen', action: () => openEntry(entry) },
        'separator',
        { label: 'Kopieren', action: () => clipSelected('copy') },
        { label: 'Ausschneiden', action: () => clipSelected('cut') },
        { label: 'Einfügen', action: () => pasteHere(), disabled: !state.clipboard },
        'separator',
        { label: 'Umbenennen', action: () => renameSelected() },
        { label: 'In den Papierkorb', action: () => trashSelected() },
      ]);
    }

    // Kontextmenü für den aktuellen Ordner (Rechtsklick auf freie Fläche).
    function openOrdnerMenu(x, y) {
      openContextMenu(x, y, [
        { label: 'Neuer Ordner', action: () => createFolder() },
        { label: 'Neue Textdatei', action: () => createTextFile() },
        { label: 'Einfügen', action: () => pasteHere(), disabled: !state.clipboard },
        'separator',
        { label: 'Aktualisieren', action: () => refresh() },
      ]);
    }

    async function render() {
      clearMessage();
      setSelection(null);
      updatePaste();
      renderCrumbs();
      searchHint.textContent = '';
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

    async function runSearch() {
      clearMessage();
      setSelection(null);
      updatePaste();
      renderCrumbs();
      upBtn.disabled = state.path === '';
      backBtn.disabled = state.history.length === 0;
      win.setTitle(`Dateien – Suche „${state.search}“`);

      let results;
      try {
        results = await files.search(state.search, state.path, { limit: 300 });
      } catch (error) {
        clear(list);
        showError(error);
        return;
      }
      // Veraltetes Ergebnis verwerfen, falls der Text sich inzwischen geändert hat.
      if (state.search === '') return render();

      clear(list);
      searchHint.textContent = results.length
        ? `${results.length} Treffer${results.length >= 300 ? ' (gekürzt)' : ''}`
        : 'Keine Treffer';
      if (results.length === 0) {
        list.append(el('li', { class: 'dateien-leer', text: `Nichts gefunden für „${state.search}“.` }));
        return;
      }
      for (const entry of results) list.append(renderRow(entry, true));
    }

    function renderRow(entry, showPath = false) {
      const cut = state.clipboard?.mode === 'cut' && state.clipboard.entry.path === entry.path;
      // Übergeordneten Ordner anzeigen (nur in Suchergebnissen sinnvoll).
      const parent = entry.path.includes('/') ? entry.path.slice(0, entry.path.lastIndexOf('/')) : '';
      const row = el('li', {
        class: `dateien-eintrag ist-${entry.type}${cut ? ' ist-ausgeschnitten' : ''}`,
        dataset: { path: entry.path },
        tabindex: '0',
        onclick: () => setSelection(entry),
        ondblclick: () => openEntry(entry),
        oncontextmenu: (event) => {
          event.preventDefault();
          setSelection(entry);
          openEntryMenu(event.clientX, event.clientY, entry);
        },
        onkeydown: (event) => {
          if (event.key === 'Enter') openEntry(entry);
        },
      }, [
        el('span', { class: 'dateien-name' }, [
          icon(entry.type === 'folder' ? app.icon : 'apps/dateien/datei.svg', ''),
          el('span', { class: 'dateien-name-text' }, [
            el('span', { text: entry.name }),
            showPath && parent ? el('span', { class: 'dateien-name-pfad', text: parent }) : null,
          ]),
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
        refresh();
      } catch (error) {
        showError(error);
      }
    }

    async function createTextFile() {
      const name = await promptName('Neue Textdatei', 'Name der Datei:', 'neu.txt');
      if (name == null) return;
      const pfad = join(state.path, name);
      // Nicht versehentlich eine vorhandene Datei überschreiben (writeText überschreibt).
      try {
        await files.stat(pfad);
        showError(new Error(`„${name}“ gibt es in diesem Ordner schon.`));
        return;
      } catch (error) {
        if (error.code !== 'NICHT_GEFUNDEN') {
          showError(error);
          return;
        }
      }
      try {
        await files.writeText(pfad, ''); // leere Datei anlegen
      } catch (error) {
        showError(error);
        return;
      }
      await refresh();
      apps.launch('editor', pfad); // gleich zum Bearbeiten öffnen
    }

    async function renameSelected() {
      const entry = state.selected;
      if (!entry) return;
      const name = await promptName('Umbenennen', 'Neuer Name:', entry.name);
      if (name == null || name === entry.name) return;
      try {
        await files.rename(entry.path, name);
        refresh();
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
        refresh();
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

    // Beim Schließen des Fensters ein evtl. offenes Kontextmenü wegräumen.
    return () => closeContextMenu();
  },
};

function toolButton(symbol, label, onClick) {
  return el('button', { class: 'dateien-knopf', type: 'button', title: label, 'aria-label': label, onclick: onClick }, [symbol]);
}

function join(dir, name) {
  return dir ? `${dir}/${name}` : name;
}

export default app;
