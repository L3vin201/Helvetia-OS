// Fehler der Systemdienste mit festem Code, damit die Oberfläche gezielt reagieren kann.
// Über IPC kommt nur die Fehlermeldung an, nicht error.code. Der Code steht deshalb in
// eckigen Klammern am Anfang (z.B. "[NICHT_GEFUNDEN] …") und wird in preload.js
// wieder als error.code bereitgestellt.
class ServiceError extends Error {
  constructor(code, message) {
    super(`[${code}] ${message}`);
    this.name = 'ServiceError';
    this.code = code;
  }
}

module.exports = { ServiceError };
