// Startmenü: öffnet sich über dem Start-Knopf der Taskleiste und listet alle Apps.
export function setupStartMenu(button, menu, registry) {
  const setOpen = (open) => {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) menu.querySelector('button')?.focus();
  };

  for (const app of registry.list()) {
    const entry = document.createElement('button');
    entry.type = 'button';
    entry.className = 'start-menu-entry';
    entry.setAttribute('role', 'menuitem');
    entry.dataset.appId = app.id;
    const img = document.createElement('img');
    img.src = app.icon;
    img.alt = '';
    const label = document.createElement('span');
    label.textContent = app.name;
    entry.append(img, label);
    entry.addEventListener('click', () => {
      setOpen(false);
      registry.launch(app.id);
    });
    menu.append(entry);
  }

  button.addEventListener('click', () => setOpen(menu.hidden));
  document.addEventListener('pointerdown', (event) => {
    if (!menu.hidden && !menu.contains(event.target) && !button.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      button.focus();
    }
  });
}
