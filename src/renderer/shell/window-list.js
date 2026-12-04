// Fensterliste in der Taskleiste: ein runder Knopf pro offenem Fenster.
// Klick auf das aktive Fenster minimiert es, sonst wird es nach vorne geholt.
export function setupWindowList(listElement, windowManager) {
  const render = () => {
    listElement.replaceChildren(
      ...windowManager.windows().map((win) => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'desktop-action desktop-window';
        const active = win.id === windowManager.focusedId && !win.minimized;
        button.classList.toggle('is-active', active);
        button.classList.toggle('is-minimized', win.minimized);
        button.title = win.title;
        button.setAttribute('aria-label', win.title);
        button.setAttribute('aria-pressed', String(active));
        if (win.iconUrl) {
          const img = document.createElement('img');
          img.src = win.iconUrl;
          img.alt = '';
          button.append(img);
        }
        button.addEventListener('click', () => {
          if (win.id === windowManager.focusedId && !win.minimized) win.minimize();
          else win.restore();
        });
        item.append(button);
        return item;
      }),
    );
  };
  windowManager.addEventListener('change', render);
  render();
}
