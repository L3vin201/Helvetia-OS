// Fenster-System: erstellt, verschiebt, vergrößert, fokussiert, minimiert, maximiert,
// dockt an (oben = Vollbild, links/rechts = halbe Seite) und schließt Fenster.
//
// Schnittstelle:
//   const wm = new WindowManager(layerElement)
//   const win = wm.open({ title, icon, width, height, minWidth, minHeight, onClose })
//     win.id, win.contentElement, win.focus(), win.minimize(), win.restore(),
//     win.toggleMaximize(), win.close(), win.setTitle(text)
//   wm.windows()            → Liste der offenen Fenster (Reihenfolge des Öffnens)
//   wm.focusedId            → id des aktiven Fensters oder null
//   wm.destroy()            → entfernt globale Listener (beim Herunterfahren)
//   wm.addEventListener('change', handler)  → bei jeder Änderung (öffnen, schließen,
//                                             Fokus, minimieren, Titel)

const CASCADE_STEP = 28;
const DEFAULT_MIN_WIDTH = 240;
const DEFAULT_MIN_HEIGHT = 140;
// So viel vom Fenster muss sichtbar bleiben, damit man es nie „verliert“.
const KEEP_VISIBLE = 80;
// Ränder zum Anfassen für die Größenänderung (Nord, Süd, Ost, West und Ecken).
const RESIZE_EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
// Abstand zum Desktop-Rand, bei dem ein gezogenes Fenster andockt (oben = Vollbild,
// links/rechts = halbe Bildschirmseite), mit Vorschau wie bei üblichen Oberflächen.
const SNAP_EDGE = 24;

export class WindowManager extends EventTarget {
  #layer;
  #windows = new Map();
  #nextId = 1;
  #nextZ = 1;
  #cascade = 0;
  #onViewportResize;
  #snapPreview = null; // Vorschau-Rechteck beim Andocken
  focusedId = null;

  constructor(layerElement) {
    super();
    this.#layer = layerElement;
    // Ändert sich die Fläche (z.B. Auflösung der VM, Fenstergröße), bleiben alle
    // Fenster sichtbar und passen sich der neuen Größe an.
    this.#onViewportResize = () => this.#keepAllOnScreen();
    window.addEventListener('resize', this.#onViewportResize);
  }

  destroy() {
    window.removeEventListener('resize', this.#onViewportResize);
    this.#snapPreview?.remove();
    this.#snapPreview = null;
  }

  windows() {
    return [...this.#windows.values()];
  }

  open({ title, icon = null, width = 640, height = 420, minWidth = DEFAULT_MIN_WIDTH, minHeight = DEFAULT_MIN_HEIGHT, onClose = null, onGeometryChange = null }) {
    const id = this.#nextId++;
    const element = this.#buildElement(title, icon);
    this.#layer.append(element.root);

    const win = new AppWindow(this, id, element, onClose, {
      minWidth: Math.max(DEFAULT_MIN_WIDTH, minWidth),
      minHeight: Math.max(DEFAULT_MIN_HEIGHT, minHeight),
      onGeometryChange,
    });
    this.#windows.set(id, win);
    this.#place(win, width, height);
    this.#makeDraggable(win, element.titlebar);
    this.#makeResizable(win);

    element.root.addEventListener('pointerdown', () => this.focus(id));
    element.buttons.minimize.addEventListener('click', () => win.minimize());
    element.buttons.maximize.addEventListener('click', () => win.toggleMaximize());
    element.buttons.close.addEventListener('click', () => win.close());
    element.titlebar.addEventListener('dblclick', (event) => {
      if (!event.target.closest('button')) win.toggleMaximize();
    });

    this.focus(id);
    return win;
  }

  focus(id) {
    const win = this.#windows.get(id);
    if (!win) return;
    if (win.minimized) {
      win.minimized = false;
      win.element.root.hidden = false;
    }
    win.element.root.style.zIndex = String(this.#nextZ++);
    if (this.focusedId !== id) {
      this.#windows.forEach((w) => w.element.root.classList.toggle('is-focused', w.id === id));
      this.focusedId = id;
    }
    this.#emit();
  }

  /** @internal von AppWindow aufgerufen */
  _minimize(win) {
    win.minimized = true;
    win.element.root.hidden = true;
    win.element.root.classList.remove('is-focused');
    if (this.focusedId === win.id) this.focusedId = this.#topmostVisibleId();
    if (this.focusedId) this.#windows.get(this.focusedId).element.root.classList.add('is-focused');
    this.#emit();
  }

  /** @internal von AppWindow aufgerufen */
  _close(win) {
    win.element.root.remove();
    this.#windows.delete(win.id);
    if (this.#windows.size === 0) this.#cascade = 0;
    if (this.focusedId === win.id) {
      this.focusedId = null;
      const next = this.#topmostVisibleId();
      if (next) {
        this.focus(next);
        return;
      }
    }
    this.#emit();
  }

  /** @internal von AppWindow aufgerufen */
  _changed() {
    this.#emit();
  }

  #emit() {
    this.dispatchEvent(new Event('change'));
  }

  // Gemerkte Geometrie einer App beim Öffnen anwenden, aber in den sichtbaren
  // Bereich einpassen (falls sich die Auflösung seit dem letzten Mal geändert hat).
  applySavedGeometry(win, geom) {
    const { width, height } = this.#layerSize();
    const w = clamp(Math.max(geom.width, win.minWidth), win.minWidth, width);
    const h = clamp(Math.max(geom.height, win.minHeight), win.minHeight, height);
    win.setGeometry({
      width: w,
      height: h,
      left: clamp(geom.left, KEEP_VISIBLE - w, width - KEEP_VISIBLE),
      top: clamp(geom.top, 0, Math.max(0, height - win.titlebarHeight)),
    });
  }

  #topmostVisibleId() {
    let best = null;
    this.#windows.forEach((w) => {
      if (w.minimized) return;
      if (!best || Number(w.element.root.style.zIndex) > Number(best.element.root.style.zIndex)) best = w;
    });
    return best ? best.id : null;
  }

  #buildElement(title, icon) {
    const root = document.createElement('section');
    root.className = 'window';
    root.setAttribute('role', 'dialog');

    const titlebar = document.createElement('header');
    titlebar.className = 'window-titlebar';

    if (icon) {
      const img = document.createElement('img');
      img.className = 'window-icon';
      img.src = icon;
      img.alt = '';
      titlebar.append(img);
    }

    const titleText = document.createElement('span');
    titleText.className = 'window-title';
    titleText.textContent = title;
    titlebar.append(titleText);

    const controls = document.createElement('div');
    controls.className = 'window-controls';
    const buttons = {
      minimize: makeButton('window-minimize', 'Minimieren', '–'),
      maximize: makeButton('window-maximize', 'Maximieren', '□'),
      close: makeButton('window-close', 'Schließen', '×'),
    };
    controls.append(buttons.minimize, buttons.maximize, buttons.close);
    titlebar.append(controls);

    const content = document.createElement('div');
    content.className = 'window-content';

    root.append(titlebar, content);

    // Griffe für die Größenänderung (unsichtbar, nur zum Anfassen).
    const resizers = {};
    for (const edge of RESIZE_EDGES) {
      const grip = document.createElement('div');
      grip.className = `window-resizer window-resizer-${edge}`;
      resizers[edge] = grip;
      root.append(grip);
    }

    root.setAttribute('aria-label', title);
    return { root, titlebar, titleText, content, buttons, resizers };
  }

  #place(win, width, height) {
    const bounds = this.#layer.getBoundingClientRect();
    const w = Math.max(win.minWidth, Math.min(width, bounds.width));
    const h = Math.max(win.minHeight, Math.min(height, bounds.height));
    const baseX = Math.max(0, (bounds.width - w) / 2 - 3 * CASCADE_STEP);
    const baseY = Math.max(0, (bounds.height - h) / 2 - 3 * CASCADE_STEP);
    const offset = (this.#cascade++ % 7) * CASCADE_STEP;
    win.setGeometry({
      left: Math.min(baseX + offset, Math.max(0, bounds.width - w)),
      top: Math.min(baseY + offset, Math.max(0, bounds.height - h)),
      width: w,
      height: h,
    });
  }

  #layerSize() {
    const bounds = this.#layer.getBoundingClientRect();
    return { width: bounds.width, height: bounds.height };
  }

  #keepAllOnScreen() {
    const { width, height } = this.#layerSize();
    for (const win of this.#windows.values()) {
      if (win.maximized) continue;
      const g = win.geometry;
      const w = Math.min(g.width, width);
      const h = Math.min(g.height, height);
      win.setGeometry({
        width: w,
        height: h,
        left: clamp(g.left, KEEP_VISIBLE - w, width - KEEP_VISIBLE),
        top: clamp(g.top, 0, Math.max(0, height - win.titlebarHeight)),
      });
    }
  }

  #makeDraggable(win, handle) {
    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.target.closest('button') || win.maximized) return;
      const start = win.geometry;
      const layer = this.#layer.getBoundingClientRect();
      let snapZone = null;
      startPointerDrag(
        win,
        handle,
        event,
        (dx, dy, moveEvent) => {
          const { width, height } = this.#layerSize();
          win.setGeometry({
            ...start,
            // Titelleiste muss immer erreichbar bleiben.
            left: clamp(start.left + dx, KEEP_VISIBLE - start.width, width - KEEP_VISIBLE),
            top: clamp(start.top + dy, 0, Math.max(0, height - win.titlebarHeight)),
          });
          snapZone = this.#snapZoneForPointer(moveEvent, layer);
          this.#showSnapPreview(snapZone);
        },
        () => {
          this.#hideSnapPreview();
          if (snapZone) this.#applySnap(win, snapZone);
        },
      );
    });
  }

  // Bestimmt die Andock-Zone anhand der Zeigerposition am Desktop-Rand.
  #snapZoneForPointer(event, layer) {
    if (event.clientY <= layer.top + SNAP_EDGE) return 'max';
    if (event.clientX <= layer.left + SNAP_EDGE) return 'left';
    if (event.clientX >= layer.right - SNAP_EDGE) return 'right';
    return null;
  }

  // Rechteck einer Andock-Zone im Desktop-Koordinatensystem.
  #snapRect(zone) {
    const { width, height } = this.#layerSize();
    if (zone === 'max') return { left: 0, top: 0, width, height };
    const w = Math.round(width / 2);
    return { left: zone === 'left' ? 0 : width - w, top: 0, width: w, height };
  }

  #showSnapPreview(zone) {
    if (!zone) return this.#hideSnapPreview();
    if (!this.#snapPreview) {
      this.#snapPreview = document.createElement('div');
      this.#snapPreview.className = 'snap-vorschau';
      this.#snapPreview.setAttribute('aria-hidden', 'true');
      this.#layer.append(this.#snapPreview);
    }
    const rect = this.#snapRect(zone);
    const style = this.#snapPreview.style;
    style.left = `${rect.left}px`;
    style.top = `${rect.top}px`;
    style.width = `${rect.width}px`;
    style.height = `${rect.height}px`;
    this.#snapPreview.hidden = false;
  }

  #hideSnapPreview() {
    if (this.#snapPreview) this.#snapPreview.hidden = true;
  }

  #applySnap(win, zone) {
    if (zone === 'max') {
      if (!win.maximized) win.toggleMaximize();
      return;
    }
    if (win.maximized) win.toggleMaximize(); // erst lösen, dann als halbes Fenster setzen
    const rect = this.#snapRect(zone);
    win.setGeometry({ ...rect, width: Math.max(win.minWidth, rect.width), height: Math.max(win.minHeight, rect.height) });
  }

  #makeResizable(win) {
    for (const edge of RESIZE_EDGES) {
      const grip = win.element.resizers[edge];
      grip.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || win.maximized) return;
        event.stopPropagation(); // nicht zugleich verschieben
        const start = win.geometry;
        const { width: layerW, height: layerH } = this.#layerSize();
        startPointerDrag(win, grip, event, (dx, dy) => {
          let { left, top, width, height } = start;
          if (edge.includes('e')) width = clamp(start.width + dx, win.minWidth, layerW - start.left);
          if (edge.includes('s')) height = clamp(start.height + dy, win.minHeight, layerH - start.top);
          if (edge.includes('w')) {
            // Linke Kante: Breite wächst nach links, der rechte Rand bleibt fest.
            const right = start.left + start.width;
            width = clamp(start.width - dx, win.minWidth, right);
            left = right - width;
          }
          if (edge.includes('n')) {
            const bottom = start.top + start.height;
            height = clamp(start.height - dy, win.minHeight, bottom);
            top = bottom - height;
          }
          win.setGeometry({ left, top, width, height });
        });
      });
    }
  }
}

// Gemeinsame Zeiger-Logik für Verschieben und Größenänderung: fängt den Zeiger ein,
// ruft onMove(dx, dy, event) und am Ende onEnd(), dann räumt sie auf.
function startPointerDrag(win, handle, downEvent, onMove, onEnd = null) {
  const root = win.element.root;
  const startX = downEvent.clientX;
  const startY = downEvent.clientY;
  handle.setPointerCapture(downEvent.pointerId);
  root.classList.add('is-interacting');

  const move = (event) => onMove(event.clientX - startX, event.clientY - startY, event);
  const up = () => {
    root.classList.remove('is-interacting');
    handle.releasePointerCapture?.(downEvent.pointerId);
    handle.removeEventListener('pointermove', move);
    handle.removeEventListener('pointerup', up);
    handle.removeEventListener('pointercancel', up);
    if (onEnd) onEnd();
    win._notifyGeometryChange();
  };
  handle.addEventListener('pointermove', move);
  handle.addEventListener('pointerup', up);
  handle.addEventListener('pointercancel', up);
}

class AppWindow {
  minimized = false;
  maximized = false;
  #manager;
  #onClose;
  #onGeometryChange;
  #closed = false;
  // Gemerkte Geometrie, damit sie das Maximieren überlebt und bei Auflösungswechsel
  // bekannt ist (die CSS-Klasse is-maximized überschreibt sie nur sichtbar).
  #geometry = { left: 0, top: 0, width: 640, height: 420 };

  constructor(manager, id, element, onClose, { minWidth, minHeight, onGeometryChange }) {
    this.#manager = manager;
    this.id = id;
    this.element = element;
    this.#onClose = onClose;
    this.#onGeometryChange = onGeometryChange;
    this.minWidth = minWidth;
    this.minHeight = minHeight;
  }

  /** @internal vom Fenster-System nach Verschieben/Größenänderung aufgerufen */
  _notifyGeometryChange() {
    if (!this.maximized && this.#onGeometryChange) this.#onGeometryChange(this.geometry);
  }

  get contentElement() {
    return this.element.content;
  }

  get title() {
    return this.element.titleText.textContent;
  }

  get iconUrl() {
    const img = this.element.titlebar.querySelector('.window-icon');
    return img ? img.getAttribute('src') : null;
  }

  get geometry() {
    return { ...this.#geometry };
  }

  get titlebarHeight() {
    return this.element.titlebar.offsetHeight || 40;
  }

  setGeometry({ left, top, width, height }) {
    this.#geometry = { left, top, width, height };
    const root = this.element.root;
    root.style.left = `${Math.round(left)}px`;
    root.style.top = `${Math.round(top)}px`;
    root.style.width = `${Math.round(width)}px`;
    root.style.height = `${Math.round(height)}px`;
  }

  setTitle(text) {
    this.element.titleText.textContent = text;
    this.element.root.setAttribute('aria-label', text);
    this.#manager._changed();
  }

  focus() {
    this.#manager.focus(this.id);
  }

  minimize() {
    this.#manager._minimize(this);
  }

  restore() {
    this.#manager.focus(this.id);
  }

  toggleMaximize() {
    this.maximized = !this.maximized;
    this.element.root.classList.toggle('is-maximized', this.maximized);
    const label = this.maximized ? 'Wiederherstellen' : 'Maximieren';
    this.element.buttons.maximize.setAttribute('aria-label', label);
    this.element.buttons.maximize.title = label;
  }

  close() {
    if (this.#closed) return;
    this.#closed = true;
    try {
      if (this.#onClose) this.#onClose();
    } finally {
      this.#manager._close(this);
    }
  }
}

function makeButton(className, label, symbol) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = symbol;
  button.title = label;
  button.setAttribute('aria-label', label);
  return button;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
