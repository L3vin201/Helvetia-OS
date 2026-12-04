const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { WindowStateStore } = require('../src/main/services/window-state-store');

let dir, file;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'helvetia-winstate-'));
  file = path.join(dir, 'sub', 'windows.json');
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

const geom = (o = {}) => ({ left: 10, top: 20, width: 300, height: 200, ...o });

test('leer ohne Datei', () => {
  const s = WindowStateStore.load(file);
  assert.equal(s.get('dateien'), null);
  assert.deepEqual(s.getAll(), {});
});

test('set + get + Persistenz', async () => {
  const s = WindowStateStore.load(file);
  await s.set('dateien', geom({ left: 15.6 }));
  assert.deepEqual(s.get('dateien'), { left: 16, top: 20, width: 300, height: 200 }); // gerundet
  const reloaded = WindowStateStore.load(file);
  assert.deepEqual(reloaded.get('dateien'), { left: 16, top: 20, width: 300, height: 200 });
});

test('get liefert Kopie (keine Außenwirkung)', async () => {
  const s = WindowStateStore.load(file);
  await s.set('a', geom());
  const g = s.get('a');
  g.left = 9999;
  assert.equal(s.get('a').left, 10);
});

test('ungültige Geometrie wird ignoriert', async () => {
  const s = WindowStateStore.load(file);
  for (const bad of [null, {}, { left: 1, top: 2, width: 3 }, geom({ width: 0 }), geom({ left: NaN }), geom({ height: -5 }), geom({ top: 'x' })]) {
    await s.set('a', bad);
  }
  assert.equal(s.get('a'), null);
  assert.equal(fs.existsSync(file), false);
});

test('beschädigte Datei → leer, kein Absturz', () => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '{ kaputt');
  const original = console.error; console.error = () => {};
  try {
    const s = WindowStateStore.load(file);
    assert.deepEqual(s.getAll(), {});
  } finally { console.error = original; }
});

test('mehrere Apps unabhängig', async () => {
  const s = WindowStateStore.load(file);
  await s.set('dateien', geom({ left: 1 }));
  await s.set('editor', geom({ left: 2 }));
  assert.equal(s.get('dateien').left, 1);
  assert.equal(s.get('editor').left, 2);
  assert.deepEqual(Object.keys(WindowStateStore.load(file).getAll()).sort(), ['dateien', 'editor']);
});
