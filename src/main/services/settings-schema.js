// Alle bekannten Einstellungen mit Standardwert.
// Der Typ des Standardwerts legt fest, welcher Typ gespeichert werden darf.
// Neue Einstellung: hier eintragen (Schlüssel: bereich.name, kleingeschrieben).
const SETTINGS_DEFAULTS = Object.freeze({
  'system.sprache': 'de-CH',
  'desktop.hintergrund': 'alpengluehen',
  // Große Uhr auf dem Desktop anzeigen.
  'desktop.uhrAnzeigen': true,
  'uhr.sekundenAnzeigen': false,
  // Fenster merken sich Größe und Position je App bis zum nächsten Start.
  'fenster.positionMerken': true,
  // Sanfte Ein-/Ausblendung beim Öffnen und Schließen von Fenstern.
  'fenster.effekte': true,
  // Zuletzt offene Apps beim nächsten Start wieder öffnen.
  'sitzung.appsMerken': true,
});

module.exports = { SETTINGS_DEFAULTS };
