// Alle bekannten Einstellungen mit Standardwert.
// Der Typ des Standardwerts legt fest, welcher Typ gespeichert werden darf.
// Neue Einstellung: hier eintragen (Schlüssel: bereich.name, kleingeschrieben).
const SETTINGS_DEFAULTS = Object.freeze({
  'system.sprache': 'de-CH',
  'desktop.hintergrund': 'alpengluehen',
  'uhr.sekundenAnzeigen': false,
});

module.exports = { SETTINGS_DEFAULTS };
