// Fenster-System: erstellt, verschiebt, fokussiert, minimiert, maximiert und schließt
// Fenster innerhalb des Desktops.
//
// Schnittstelle:
//   const wm = new WindowManager(layerElement)
//   const win = wm.open({ title, icon, width, height, onClose })
//     win.id, win.contentElement, win.focus(), win.minimize(), win.restore(),
//     win.toggleMaximize(), win.close(), win.setTitle(text)
//   wm.windows()            → Liste der offenen Fenster (Reihenfolge des Öffnens)
//   wm.focusedId            → id des aktiven Fensters oder null
//   wm.addEventListener('change', handler)  → bei jeder Änderung (öffnen, schließen,
//                                             Fokus, minimieren, Titel)

const CASCADE_STEP = 28;
const MIN_WIDTH = 240;
const MIN_HEIGHT = 140;

export class WindowManager extends EventTarget {
  #layer;
  #windows = new Map();
  #nextId = 1;
  #nextZ = 1;
  #cascade = 0;
  focusedId = null;

  constructor(layerElement) {
    super();
    this.#layer = layerElement;
  }

  windows() {
    return [...this.#windows.values()];
  }

  open({ title, icon = null, width = 640, height = 420, onClose = null }) {
    const id = this.#nextId++;
    const element = this.#buildElement(title, icon);
    this.#layer.append(element.root);

    const win = new AppWindow(this, id, element, onClose);
    this.#windows.set(id, win);
    this.#place(element.root, width, height);
    this.#makeDraggable(win, element.titlebar);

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
    root.setAttribute('aria-label', title);
    return { root, titlebar, titleText, content, buttons };
  }

  #place(root, width, height) {
    const bounds = this.#layer.getBoundingClientRect();
    const w = Math.max(MIN_WIDTH, Math.min(width, bounds.width));
    const h = Math.max(MIN_HEIGHT, Math.min(height, bounds.height));
    const baseX = Math.max(0, (bounds.width - w) / 2 - 3 * CASCADE_STEP);
    const baseY = Math.max(0, (bounds.height - h) / 2 - 3 * CASCADE_STEP);
    const offset = (this.#cascade++ % 7) * CASCADE_STEP;
    root.style.width = `${w}px`;
    root.style.height = `${h}px`;
    root.style.left = `${Math.min(baseX + offset, Math.max(0, bounds.width - w))}px`;
    root.style.top = `${Math.min(baseY + offset, Math.max(0, bounds.height - h))}px`;
  }

  #makeDraggable(win, handle) {
    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.target.closest('button') || win.maximized) return;
      const root = win.element.root;
      const startX = event.clientX;
      const startY = event.clientY;
      const startLeft = root.offsetLeft;
      const startTop = root.offsetTop;
      handle.setPointerCapture(event.pointerId);
      root.classList.add('is-dragging');

      const onMove = (moveEvent) => {
        const bounds = this.#layer.getBoundingClientRect();
        // Titelleiste muss immer erreichbar bleiben, damit das Fenster nicht „verloren geht“.
        const left = clamp(startLeft + moveEvent.clientX - startX, 80 - root.offsetWidth, bounds.width - 80);
        const top = clamp(startTop + moveEvent.clientY - startY, 0, bounds.height - handle.offsetHeight);
        root.style.left = `${left}px`;
        root.style.top = `${top}px`;
      };
      const onUp = () => {
        root.classList.remove('is-dragging');
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onUp);
        handle.removeEventListener('pointercancel', onUp);
      };
      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onUp);
      handle.addEventListener('pointercancel', onUp);
    });
  }
}

class AppWindow {
  minimized = false;
  maximized = false;
  #manager;
  #onClose;
  #closed = false;

  constructor(manager, id, element, onClose) {
    this.#manager = manager;
    this.id = id;
    this.element = element;
    this.#onClose = onClose;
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
    this.element.buttons.maximize.setAttribute('aria-label', this.maximized ? 'Wiederherstellen' : 'Maximieren');
    this.element.buttons.maximize.title = this.element.buttons.maximize.getAttribute('aria-label');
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
