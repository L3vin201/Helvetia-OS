// Wiederverwendbares Kontextmenü (Rechtsklick) für Apps und Shell.
//
//   openContextMenu(x, y, items)
//     x, y   → Bildschirmkoordinaten (z.B. event.clientX/Y)
//     items  → Liste aus Einträgen und 'separator':
//              { label, action, disabled? }  oder  'separator'
//   closeContextMenu()  → schließt ein offenes Menü
//
// Es ist immer höchstens ein Menü offen. Das Menü schließt bei Klick nach außen,
// Escape, Scrollen, Fensterwechsel oder Größenänderung. Baut DOM sicher (kein innerHTML).
import { el } from './dom.js';

let offenes = null; // { cleanup } des aktuell offenen Menüs

export function openContextMenu(x, y, items) {
  closeContextMenu();

  const buttons = [];
  const menu = el('div', { class: 'kontextmenue', role: 'menu', tabindex: '-1' });
  for (const item of items) {
    if (item === 'separator') {
      menu.append(el('div', { class: 'kontextmenue-trenner', role: 'separator' }));
      continue;
    }
    const button = el('button', {
      class: 'kontextmenue-eintrag',
      type: 'button',
      role: 'menuitem',
      disabled: Boolean(item.disabled),
      onclick: () => {
        closeContextMenu();
        try {
          item.action?.();
        } catch (error) {
          console.error('Kontextmenü-Aktion fehlgeschlagen:', error);
        }
      },
    }, [item.label]);
    buttons.push(button);
    menu.append(button);
  }

  document.body.append(menu);

  // In den sichtbaren Bereich schieben.
  const rect = menu.getBoundingClientRect();
  const left = Math.max(4, Math.min(x, window.innerWidth - rect.width - 4));
  const top = Math.max(4, Math.min(y, window.innerHeight - rect.height - 4));
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;

  const aktive = () => buttons.filter((b) => !b.disabled);
  aktive()[0]?.focus();

  const onPointer = (event) => {
    if (!menu.contains(event.target)) closeContextMenu();
  };
  const onKey = (event) => {
    if (event.key === 'Escape') {
      closeContextMenu();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const liste = aktive();
      if (liste.length === 0) return;
      const index = liste.indexOf(document.activeElement);
      const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
      liste[(next + liste.length) % liste.length].focus();
    }
  };

  // Erst im nächsten Tick lauschen, damit der auslösende Klick das Menü nicht sofort schließt.
  const timer = setTimeout(() => {
    window.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('blur', closeContextMenu);
    window.addEventListener('resize', closeContextMenu);
    window.addEventListener('wheel', closeContextMenu, true);
  }, 0);

  offenes = {
    cleanup: () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('blur', closeContextMenu);
      window.removeEventListener('resize', closeContextMenu);
      window.removeEventListener('wheel', closeContextMenu, true);
      menu.remove();
    },
  };
}

export function closeContextMenu() {
  if (!offenes) return;
  const aktuell = offenes;
  offenes = null;
  aktuell.cleanup();
}
