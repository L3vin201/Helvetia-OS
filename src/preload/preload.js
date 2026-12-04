// Preload: einzige Brücke zwischen Hauptprozess und Oberfläche.
// Neue Funktionen für die Oberfläche hier gezielt über contextBridge freigeben,
// niemals ganze Node-Module oder ipcRenderer selbst durchreichen.
//
// Schnittstelle in der Oberfläche: window.helvetia
//   helvetia.system.getInfo() → Promise<SystemInfo>  (siehe src/main/ipc/system.js)
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('helvetia', {
  system: {
    getInfo: () => ipcRenderer.invoke('system:get-info'),
  },
});
