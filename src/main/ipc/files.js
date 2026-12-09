// IPC-Handler für Dateien (siehe services/file-service.js).
// Kanäle: 'files:list', 'files:stat', 'files:read-text', 'files:write-text',
//         'files:create-folder', 'files:rename', 'files:copy', 'files:move',
//         'files:search', 'files:trash'
const { handle } = require('./handle');

function registerFileHandlers(files) {
  handle('files:list', (dir) => files.list(dir));
  handle('files:stat', (p) => files.stat(p));
  handle('files:read-text', (p) => files.readText(p));
  handle('files:write-text', (p, text) => files.writeText(p, text));
  handle('files:create-folder', (p) => files.createFolder(p));
  handle('files:rename', (p, newName) => files.rename(p, newName));
  handle('files:copy', (p, targetDir) => files.copy(p, targetDir));
  handle('files:move', (p, targetDir) => files.move(p, targetDir));
  handle('files:search', (query, dir, options) => files.search(query, dir, options));
  handle('files:trash', (p) => files.trash(p));
}

module.exports = { registerFileHandlers };
