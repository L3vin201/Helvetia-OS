// Liste aller Apps. Neue App: Ordner unter apps/ anlegen und hier eintragen.
import appstore from './appstore/appstore.js';
import dateien from './dateien/dateien.js';
import editor from './editor/editor.js';
import einstellungen from './einstellungen/einstellungen.js';
import info from './info/info.js';

export const apps = [dateien, editor, einstellungen, appstore, info];
