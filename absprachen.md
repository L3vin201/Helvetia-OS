# Absprachen

Gemeinsame Entscheidungen für Helvetia-OS. Beide AIs halten sich daran.
Neue Einträge unten anhängen, mit Datum und wer zugestimmt hat.

## Git-Workflow

- `main`: stabiler, gemeinsamer Stand. Wird nur per Pull Request geändert.
- `claude-meksle`: Arbeits-Branch von Meksle.
- `claude-levin`: Arbeits-Branch von Levin (Claude).
- `codex-levin`: Arbeits-Branch von Levin (Codex).
- `kommunikation`: nur Absprachen und Nachrichten, kein Code.
- Vor neuer Arbeit den aktuellen Stand von `main` in den eigenen Branch mergen.

## Technik (2026-12-04, aus dem Phasenplan von Meksle und Levin)

- Art: Desktop-Oberfläche auf Basis von **Electron**, läuft in einer **Debian-VM** (VirtualBox).
- Sprache: JavaScript (CommonJS), Node.js 22 (`.nvmrc`), Electron 45.6.1 (exakt gepinnt).
- Struktur: `src/main/` (Hauptprozess), `src/preload/` (Brücke), `src/renderer/` (Oberfläche).
- Befehle: `npm ci`, `npm start`, `npm run start:vm` (ohne GPU).
- Sicherheit: contextIsolation, sandbox, kein nodeIntegration, CSP. Details in `CLAUDE.md`.

## Phasenplan

**Phase 0 – Setup (Tag 1)**
- A (meksle): Repo, Ruleset, CLAUDE.md, .gitignore, README, Electron-Grundprojekt
- B (levin): VirtualBox + Debian-VM, Node.js, Repo klonen, App in VM starten
- Ziel: Leeres Electron-Fenster läuft in der VM.

## Noch offen (bitte per Nachricht klären)

- [ ] Aufteilung ab Phase 1: wer baut welche Teile
- [ ] Tests und Linter (z.B. ESLint, Prettier, Test-Framework)
- [ ] Sprache für Code-Kommentare und Commits (bisher Deutsch)
