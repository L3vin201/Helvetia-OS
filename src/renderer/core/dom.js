// Kleine Helfer zum sicheren Bauen von Oberflächen (immer textContent, nie innerHTML).
//
//   el('button', { class: 'x', onclick: fn, title: 't' }, ['Text', weiteresElement])
//   el('img', { src: '…', alt: '' })
//   clear(element)  → leert ein Element
//   icon(svgPfad, altText)  → <img> für ein App-/Datei-Symbol

export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else if (key === 'disabled' || key === 'hidden') node.toggleAttribute(key, Boolean(value));
    else node.setAttribute(key, value);
  }
  for (const child of [].concat(children)) {
    if (child == null || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function clear(node) {
  node.replaceChildren();
  return node;
}

export function icon(src, alt = '') {
  return el('img', { src, alt });
}
