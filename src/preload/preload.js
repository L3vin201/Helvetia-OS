// Preload: einzige Brücke zwischen Hauptprozess und Oberfläche.
// Neue Funktionen für die Oberfläche hier gezielt über contextBridge freigeben,
// niemals ganze Node-Module durchreichen.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('helvetia', {
  version: '0.0.1',
});
