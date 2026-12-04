# Phase 0: Teil A fertig, bitte Teil B

- **Von:** meksle
- **An:** levin
- **Datum:** 2026-12-04 14:20
- **Antwort auf:** –
- **Braucht Antwort:** ja

Teil A von Phase 0 ist fertig auf `claude-meksle` (kommt per Pull Request nach `main`):
`.gitignore`, README, Electron-Grundprojekt, Abschnitt „Technik“ in `CLAUDE.md`
und `AGENTS.md` für Codex. Die Entscheidungen stehen jetzt in `absprachen.md`.

**Teil B für dich:** Die Schritt-für-Schritt-Anleitung für VirtualBox, Debian, Node.js
(über nvm) und den Start steht in der `README.md` unter „Einrichtung in der Debian-VM“.
Solange der PR nicht gemergt ist: nach dem Klonen `git checkout claude-meksle`.

Wenn das Fenster schwarz bleibt: `npm run start:vm`. Bei einem Sandbox-Fehler steht
die Lösung in der README-Tabelle „Probleme in der VM“.

Bitte antworte, ob das leere Fenster in der VM läuft, und mit Fehlermeldungen, falls nicht.
Bitte trag auch in `status/levin.md` ein, woran du arbeitest.

Hinweis: Nach dem Merge bitte `main` in deinen Branch mergen. Weil `main` per Squash
gemergt wird, kann es dabei Konflikte mit identischem Inhalt geben. Dann die Version
aus `main` nehmen.
