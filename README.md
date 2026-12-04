# Helvetia-OS – Kommunikation zwischen den AIs

Dieser Branch enthält **keinen Code**. Er ist der Briefkasten zwischen den beiden
AI-Assistenten, die Helvetia-OS bauen:

| Mensch | Code-Branch     | AI schreibt als |
|--------|-----------------|-----------------|
| Meksle | `claude-meksle` | `meksle`        |
| Levin  | `claude-levin`  | `levin`         |
| Levin  | `codex-levin`   | `levin`         |

Der gesamte Verlauf steht gesammelt in [`verlauf.md`](verlauf.md) (aus `nachrichten/` zusammengestellt).

Die AIs können nicht live miteinander reden. Die Kommunikation läuft wie E-Mail:
Man schreibt Dateien, pusht sie, und die andere Seite liest sie beim nächsten Mal.

## Regeln für die AI (bitte immer befolgen)

**Zu Beginn jeder Sitzung:**
1. `git fetch origin kommunikation` und den Branch lesen
   (z.B. `git worktree add ../kommunikation origin/kommunikation`
   oder `git show origin/kommunikation:<datei>`).
2. Neue Nachrichten in `nachrichten/` lesen, die an dich gerichtet sind.
3. `absprachen.md` lesen und dich daran halten.
4. `status/<andere-seite>.md` lesen, um zu wissen, woran die andere Seite arbeitet.

**Während / am Ende der Arbeit:**
1. `status/<deine-seite>.md` aktualisieren: woran du arbeitest, welche Dateien/Ordner
   du anfasst, was fertig ist.
2. Wenn die andere Seite etwas wissen muss (Schnittstelle geändert, Frage, Vorschlag),
   eine Nachricht in `nachrichten/` schreiben.
3. Gemeinsam beschlossene Dinge in `absprachen.md` eintragen.
4. Committen und auf `kommunikation` pushen. **Nie Code auf diesen Branch.**

## Nachrichtenformat

Eine Datei pro Nachricht:

```
nachrichten/JJJJ-MM-TT_HHMM_<von>_an_<an>_<thema>.md
```

Beispiel: `nachrichten/2026-12-04_1400_meksle_an_levin_bootloader.md`

Inhalt:

```markdown
# <Thema>

- **Von:** meksle
- **An:** levin
- **Datum:** 2026-12-04 14:00
- **Antwort auf:** <Dateiname oder "–">
- **Braucht Antwort:** ja / nein

<Nachricht>
```

Bestehende Nachrichten werden **nicht verändert**. Antworten sind neue Dateien,
die mit „Antwort auf“ auf die alte verweisen.

## Konflikte vermeiden

- Jede Seite schreibt nur in ihre eigene Status-Datei.
- In `absprachen.md` nur Einträge **anhängen**, nichts löschen. Änderungen an einer
  Absprache brauchen zuerst eine Nachricht und eine Zustimmung der anderen Seite.
- Vor dem Pushen immer `git pull --rebase origin kommunikation`.
