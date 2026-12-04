const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { SettingsStore } = require('../src/main/services/settings-store');

const DEFAULTS = Object.freeze({ 'system.sprache': 'de-CH', 'uhr.sekundenAnzeigen': false, 'audio.lautstaerke': 50 });
let dir;
let file;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'helvetia-settings-'));
  file = path.join(dir, 'unterordner', 'settings.json');
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

test('Standardwerte ohne Datei', () => {
  const store = SettingsStore.load(file, DEFAULTS);
  assert.deepEqual(store.getAll(), DEFAULTS);
});

test('set speichert dauerhaft und meldet Änderungen', async () => {
  const store = SettingsStore.load(file, DEFAULTS);
  const changes = [];
  store.on('change', (c) => changes.push(c));
  await store.set('uhr.sekundenAnzeigen', true);
  await store.set('uhr.sekundenAnzeigen', true); // keine Änderung → kein Ereignis
  await store.set('audio.lautstaerke', 70);
  assert.deepEqual(changes, [
    { key: 'uhr.sekundenAnzeigen', value: true },
    { key: 'audio.lautstaerke', value: 70 },
  ]);
  const reloaded = SettingsStore.load(file, DEFAULTS);
  assert.equal(reloaded.get('uhr.sekundenAnzeigen'), true);
  assert.equal(reloaded.get('audio.lautstaerke'), 70);
  // Nur geänderte Werte stehen in der Datei.
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { 'uhr.sekundenAnzeigen': true, 'audio.lautstaerke': 70 });
});

test('reset setzt auf Standard zurück', async () => {
  const store = SettingsStore.load(file, DEFAULTS);
  await store.set('system.sprache', 'fr-CH');
  const changes = [];
  store.on('change', (c) => changes.push(c));
  await store.reset('system.sprache');
  assert.equal(store.get('system.sprache'), 'de-CH');
  assert.deepEqual(changes, [{ key: 'system.sprache', value: 'de-CH' }]);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), {});
});

test('ungültige Schlüssel und Typen werden abgelehnt', async () => {
  const store = SettingsStore.load(file, DEFAULTS);
  assert.throws(() => store.get('gibts.nicht'), { code: 'UNBEKANNTE_EINSTELLUNG' });
  assert.throws(() => store.get('__proto__'), { code: 'UNBEKANNTE_EINSTELLUNG' });
  await assert.rejects(store.set('gibts.nicht', 1), { code: 'UNBEKANNTE_EINSTELLUNG' });
  await assert.rejects(store.set('uhr.sekundenAnzeigen', 'ja'), { code: 'UNGUELTIGER_WERT' });
  await assert.rejects(store.set('audio.lautstaerke', Number.NaN), { code: 'UNGUELTIGER_WERT' });
  await assert.rejects(store.set('system.sprache', null), { code: 'UNGUELTIGER_WERT' });
  assert.equal(fs.existsSync(file), false);
});

test('beschädigte Datei: wird gesichert, Standardwerte gelten', () => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '{ kaputt');
  const originalError = console.error;
  console.error = () => {};
  try {
    const store = SettingsStore.load(file, DEFAULTS);
    assert.deepEqual(store.getAll(), DEFAULTS);
  } finally {
    console.error = originalError;
  }
  const backups = fs.readdirSync(path.dirname(file)).filter((n) => n.startsWith('settings.json.defekt-'));
  assert.equal(backups.length, 1);
});

test('unbekannte oder falsch getypte Einträge in der Datei werden ignoriert', () => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ 'system.sprache': 'it-CH', 'uhr.sekundenAnzeigen': 'ja', alt: 1 }));
  const store = SettingsStore.load(file, DEFAULTS);
  assert.deepEqual(store.getAll(), { ...DEFAULTS, 'system.sprache': 'it-CH' });
});

test('viele schnelle Änderungen: letzter Stand landet in der Datei', async () => {
  const store = SettingsStore.load(file, DEFAULTS);
  await Promise.all(Array.from({ length: 20 }, (_, i) => store.set('audio.lautstaerke', i + 1)));
  assert.equal(SettingsStore.load(file, DEFAULTS).get('audio.lautstaerke'), 20);
  assert.deepEqual(fs.readdirSync(path.dirname(file)), ['settings.json']); // keine Temp-Dateien übrig
});
