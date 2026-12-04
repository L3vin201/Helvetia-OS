// Registriert einen IPC-Handler, der nur Anfragen der eigenen Oberfläche annimmt.
// Schutz für den Fall, dass jemals fremde Inhalte (z.B. eine Webseite) geladen werden:
// diese dürfen keine Systemfunktionen aufrufen.
const { ipcMain } = require('electron');

function isTrustedSender(event) {
  const url = event.senderFrame?.url ?? '';
  return url.startsWith('file://');
}

function handle(channel, handler) {
  ipcMain.handle(channel, (event, ...args) => {
    if (!isTrustedSender(event)) {
      throw new Error(`[KEIN_ZUGRIFF] Nicht erlaubter Aufruf von ${channel}`);
    }
    return handler(...args);
  });
}

module.exports = { handle };
