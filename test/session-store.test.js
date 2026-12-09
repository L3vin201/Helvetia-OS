const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { SessionStore } = require('../src/main/services/session-store');

let dir, file;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'helvetia-session-'));
  file = path.join(dir, 'sub', 'sitzung.json');
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

test('leer ohne Datei', () => {
  const s = SessionStore.load(file);
  assert.deepEqual(s.getOpenApps(), []);
});

test('setOpenApps + Persistenz', async () => {
  const s = SessionStore.load(file);
  await s.setOpenApps(['dateien', 'editor']);
  assert.deepEqual(s.getOpenApps(), ['dateien', 'editor']);
  assert.deepEqual(SessionStore.load(file).getOpenApps(), ['dateien', 'editor']);
});

test('getOpenApps liefert Kopie (keine Außenwirkung)', async () => {
  const s = SessionStore.load(file);
  await s.setOpenApps(['dateien']);
  const list = s.getOpenApps();
  list.push('hack');
  assert.deepEqual(s.getOpenApps(), ['dateien']);
});

test('ungültige ids und Dubletten werden gefiltert', async () => {
  const s = SessionStore.load(file);
  await s.setOpenApps(['dateien', 'dateien', 'Groß', 'a/b', '', 42, null, 'editor']);
  assert.deepEqual(s.getOpenApps(), ['dateien', 'editor']);
  // Kein Array → leer.
  await s.setOpenApps('dateien');
  assert.deepEqual(s.getOpenApps(), []);
});

test('beschädigte Datei → leer, kein Absturz', () => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '{ kaputt');
  const original = console.error; console.error = () => {};
  try {
    assert.deepEqual(SessionStore.load(file).getOpenApps(), []);
  } finally { console.error = original; }
});
