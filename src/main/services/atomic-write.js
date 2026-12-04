// Schreibt eine Datei atomar: erst in eine temporäre Datei, dann umbenennen.
// So bleibt bei einem Absturz mitten im Schreiben die alte Datei vollständig erhalten.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

async function writeFileAtomic(filePath, data) {
  const tempPath = path.join(
    path.dirname(filePath),
    `.${path.basename(filePath)}.${crypto.randomBytes(6).toString('hex')}.tmp`,
  );
  try {
    await fs.writeFile(tempPath, data);
    await fs.rename(tempPath, filePath);
  } catch (error) {
    await fs.rm(tempPath, { force: true });
    throw error;
  }
}

module.exports = { writeFileAtomic };
