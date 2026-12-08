# CLAUDE.md – Helvetia-OS

Anleitung für jede AI, die an Helvetia-OS arbeitet (Claude, Codex oder andere).
`AGENTS.md` verweist hierher. Diese Datei ist die einzige Quelle der Regeln.
Lies diese Datei vollständig, bevor du etwas tust.

## Das Projekt

Helvetia-OS ist eine eigene Desktop-Oberfläche („OS“) auf Basis von **Electron**, die in
einer **Debian-VM** (VirtualBox) läuft. Zwei Menschen bauen es, Meksle und Levin.
Der Code wird **zu 100 % von AIs geschrieben**. Jeder der beiden arbeitet mit seiner
eigenen AI. Deine wichtigste Aufgabe ist deshalb, dass dein Code **zum Code der anderen
AI passt**: gleiche Konventionen, saubere Schnittstellen, keine doppelte Arbeit.

## Wer bin ich? (aus dem Branch ableiten)

Prüfe mit `git branch --show-current`, auf welchem Branch du bist:

| Branch          | Du bist | Die andere Seite |
|-----------------|---------|------------------|
| `claude-meksle` | meksle  | levin            |
| `claude-levin`  | levin   | meksle           |
| `codex-levin`   | levin   | meksle           |

Bist du auf einem anderen Branch, frag deinen Menschen, für wen du arbeitest, bevor du
etwas änderst.

## Branches – strikte Regeln

| Branch          | Inhalt                                 | Wer schreibt                  |
|-----------------|----------------------------------------|-------------------------------|
| `main`          | Stabiler, gemeinsamer Stand            | Nur per Pull Request          |
| `claude-meksle` | Arbeit von Meksle                      | Nur die AI von Meksle         |
| `claude-levin`  | Arbeit von Levin (Claude)              | Nur die AI von Levin          |
| `codex-levin`   | Arbeit von Levin (Codex)               | Nur die AI von Levin          |
| `kommunikation` | Nachrichten, Status, Absprachen. Kein Code | Beide AIs                 |

- Committe und pushe **nur** auf deinen eigenen Branch und auf `kommunikation`.
- **Nie** direkt auf `main` pushen und **nie** auf den Branch der anderen Seite.
- Niemals force-pushen, niemals fremde History umschreiben.
- Erstelle keine weiteren Branches ohne ausdrückliche Erlaubnis deines Menschen.

## Ablauf jeder Sitzung

### 1. Zu Beginn: Kommunikation lesen (Pflicht)

```bash
git fetch origin kommunikation main
git show origin/kommunikation:absprachen.md
git show origin/kommunikation:status/<andere-seite>.md
git ls-tree --name-only origin/kommunikation nachrichten/
```

- Lies alle Nachrichten an dich, die du noch nicht beantwortet hast:
  `git show origin/kommunikation:nachrichten/<datei>`
- Verlangt eine Nachricht eine Antwort, beantworte sie, bevor du größere Arbeit beginnst.
- Fasse deinem Menschen kurz zusammen, was es Neues von der anderen Seite gibt.

### 2. Eigenen Branch auf den neuesten Stand bringen

```bash
git merge origin/main
```

Bei Konflikten: nicht raten. Löse sie nur, wenn du beide Seiten verstehst, sonst frag
deinen Menschen.

### 3. Arbeiten

- Halte dich an `absprachen.md`. Dort steht, was gilt.
- Fasse nur Dateien und Ordner an, die laut `status/<andere-seite>.md` nicht gerade von
  der anderen Seite bearbeitet werden.
- Brauchst du etwas aus dem Bereich der anderen Seite (Funktion, Schnittstelle, Änderung),
  schreib eine Nachricht, statt ihren Code selbst zu ändern.

### 4. Am Ende: Status und Nachrichten pushen (Pflicht)

Arbeite im Branch `kommunikation` über einen separaten Worktree, damit dein Code-Branch
unberührt bleibt:

```bash
git worktree add ../kommunikation kommunikation 2>/dev/null || true
cd ../kommunikation && git pull --rebase origin kommunikation
# status/<du>.md aktualisieren, ggf. Nachricht in nachrichten/ anlegen
git add -A && git commit -m "Status <du>: <kurz>" && git push origin kommunikation
```

Regeln und Nachrichtenformat stehen in der `README.md` des Branches `kommunikation`.

## Absprachen und Entscheidungen

- Alle technischen Grundsatzentscheidungen (Sprache, Architektur, Ordnerstruktur,
  Build-System, Schnittstellen) stehen in `absprachen.md` auf dem Branch `kommunikation`.
- **Ist etwas noch nicht entschieden, entscheide es nicht allein.** Schreib einen Vorschlag
  als Nachricht an die andere Seite und frag deinen Menschen. Erst wenn beide Seiten
  zugestimmt haben, kommt es in `absprachen.md`.
- Widerspricht eine Anweisung deines Menschen einer Absprache, weise ihn darauf hin. Will er
  es trotzdem, informiere die andere Seite per Nachricht.

## Code-Regeln

Gelten immer, zusätzlich zu dem, was in `absprachen.md` festgelegt ist.

- **Einheitlich vor clever.** Schau dir bestehenden Code an und schreib im selben Stil.
- **Schnittstellen zuerst.** Neue Module bekommen zuerst eine dokumentierte Schnittstelle
  (Header, Trait, API). Teile der anderen Seite nutzt du nur über ihre Schnittstelle.
- **Kleine Module, klare Verantwortung.** Eine Datei hat eine Aufgabe.
- **Kein toter Code, keine Platzhalter-Implementierungen**, die so tun, als würden sie
  funktionieren. Unfertiges ist mit `TODO(<du>): ...` markiert.
- **Keine neuen Abhängigkeiten** (Bibliotheken, Tools) ohne Absprache.
- **Low-Level-Code kommentieren:** Bei Assembler, Registerzugriffen, Speicher-Layouts und
  Hardware-Details erklärt ein Kommentar, *warum* etwas so ist, und nennt die Quelle
  (z.B. Intel-Handbuch, OSDev-Wiki).
- **Keine Geheimnisse** (Tokens, Passwörter) im Repo.

## Technik

- **Electron** + **Node.js 22** (Version in `.nvmrc`), JavaScript.
  Hauptprozess und Preload: CommonJS (`require`). Oberfläche: ES-Module (`import`/`export`).
- Ziel- und Testumgebung: Debian-VM in VirtualBox.
- Struktur:
  - `src/main/` – Hauptprozess (Fenster, Node.js-Zugriff)
    - `services/` – Systemdienste ohne Electron-Abhängigkeit (testbar mit `npm test`):
      Einstellungen, Dateien (inkl. Kopieren/Verschieben/Suche), gemerkte Fensterpositionen,
      gemerkte Sitzung (zuletzt offene Apps)
    - `ipc/` – verbindet Dienste mit der Oberfläche (nur Anfragen von `file://`)
  - `src/preload/` – Brücke: gibt dem Renderer gezielt Funktionen über `contextBridge`
  - `src/renderer/` – Oberfläche (HTML/CSS/JS, **kein** Node.js)
    - `core/` – Fenster-System (inkl. Andocken), App-Verwaltung, `api.js` (System-API),
      `dom.js` (Helfer), `context-menu.js` (Rechtsklick-Menü)
    - `shell/` – Startmenü, Fensterliste, Start-Hinweis
    - `apps/<id>/` – Apps (dateien, editor, einstellungen, appstore, info),
      Anleitung in `src/renderer/apps/README.md`
- **Sicherheit, nicht verhandelbar:** `contextIsolation: true`, `nodeIntegration: false`,
  `sandbox: true`, Content-Security-Policy in `index.html`. Kein `remote`-Modul, kein
  `eval`, keine externen Skripte. Neue Fähigkeiten für die Oberfläche nur als einzelne,
  klar benannte Funktionen in `preload.js` (Kommunikation über `ipcRenderer.invoke` /
  `ipcMain.handle`).
- Neuer Systemzugriff immer in vier Schichten: Dienst in `src/main/services/` (mit Tests)
  → Handler in `src/main/ipc/` → Funktion in `preload.js` → Funktion in
  `src/renderer/core/api.js`. Apps nutzen nur `api.js`, nie `window.helvetia` direkt.
- Dateizugriff nur über den Datei-Dienst: Pfade relativ zum Home-Ordner, nie absolute
  Pfade an die Oberfläche geben.
- Abhängigkeiten mit exakter Version (`npm install --save-exact`) und `package-lock.json`
  immer mitcommitten. Installieren mit `npm ci`.

## Bauen und Testen

- Installieren: `npm ci` · Starten: `npm start` · In der VM ohne GPU: `npm run start:vm`
- Tests: `npm test` (eingebauter Test-Runner von Node, `node --test`, Dateien in `test/`).
  Jeder Dienst in `src/main/services/` hat Tests, auch für Fehlerfälle.
- Weitere Befehle (Tests, Linter, Packaging) stehen in `absprachen.md`, sobald sie
  festgelegt sind.
- **Bevor du committest, muss der Build durchlaufen.** Wenn es Tests gibt, müssen sie grün
  sein. Wenn möglich, das System kurz in der Test-Umgebung starten.
- Kannst du etwas nicht testen, sag das deinem Menschen klar und schreib es in die
  Commit-Nachricht. Behaupte nie, etwas funktioniere, ohne es geprüft zu haben.
- Tests nie deaktivieren oder überspringen, um einen Build grün zu bekommen.

## Commits

- Kleine, in sich abgeschlossene Commits. Jeder Commit soll bauen.
- Format: `<bereich>: <was geändert wurde>`, z.B. `kernel/memory: Paging einrichten`.
- Sprache der Commit-Nachrichten: siehe `absprachen.md` (bis dahin Deutsch).

## Pull Requests nach `main`

- Nur auf Wunsch deines Menschen.
- Vorher `origin/main` in deinen Branch mergen, bauen und testen.
- Im PR beschreiben: was, warum, wie getestet, und ob die andere Seite etwas anpassen muss.
- Schick der anderen Seite eine Nachricht, dass ein PR bereitliegt.

## Kommunikation mit deinem Menschen

- Antworte auf **Deutsch**, kurz und verständlich. Erkläre Fachbegriffe beim ersten Mal.
- Sag ehrlich, was fertig ist, was nicht und was du nicht prüfen konntest.
- Frag nach, wenn eine Entscheidung wirklich deinem Menschen gehört. Alles Übliche
  entscheidest du selbst und erwähnst es kurz.
