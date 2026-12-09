# Helvetia-OS

Eine eigene Desktop-Oberfläche auf Basis von **Electron**, die in einer **Debian-VM**
läuft. Entwickelt von Meksle und Levin, der Code wird komplett mit AI geschrieben.

## Projektstruktur

```
src/
  main/
    main.js            Hauptprozess: App-Start, Fenster, Dienste
    services/          Systemdienste: Einstellungen, Dateien, Fensterpositionen (mit Tests)
    ipc/               Verbindung der Dienste zur Oberfläche
  preload/preload.js   Einzige Brücke zwischen Hauptprozess und Oberfläche
  renderer/            Oberfläche (kein Node.js)
    index.html, theme.css, shell.css, styles.css, renderer.js
    core/              Fenster-System, App-Verwaltung, System-API (api.js), DOM-Helfer
    shell/             Startmenü, Fensterliste, Start-Hinweis
    apps/              Apps: dateien, editor, einstellungen, appstore, info
                       (Anleitung: apps/README.md)
test/                  Tests für die Systemdienste
```

## Einrichtung in der Debian-VM

### 1. VM anlegen (VirtualBox)

- Debian (aktuelle stabile Version) mit Desktop-Umgebung installieren, z.B. GNOME oder Xfce
- Empfohlen: mindestens 4 GB RAM, 2 CPUs, 30 GB Festplatte
- Nach der Installation die **VirtualBox Guest Additions** installieren
  (bessere Auflösung, gemeinsame Zwischenablage)

### 2. Werkzeuge installieren

```bash
sudo apt update
sudo apt install -y git curl build-essential
```

Node.js 22 über nvm installieren (Debians eigenes Paket ist zu alt):

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
```

Danach das Terminal schließen und neu öffnen.

### 3. Repo klonen und starten

```bash
git clone https://github.com/L3vin201/Helvetia-OS.git
```

```bash
cd Helvetia-OS
```

```bash
nvm install
```

```bash
npm ci
```

```bash
npm start
```

`nvm install` liest die Node-Version aus `.nvmrc`. `npm ci` installiert genau die
Versionen aus `package-lock.json`.

### Probleme in der VM

| Problem | Lösung |
|---|---|
| Schwarzes oder leeres Fenster, GPU-Fehler im Terminal | `npm run start:vm` (startet ohne Grafikbeschleunigung) |
| Fehler `The SUID sandbox helper binary was found, but is not configured correctly` | `sudo chown root node_modules/electron/dist/chrome-sandbox && sudo chmod 4755 node_modules/electron/dist/chrome-sandbox` |

> **Wichtig:** Helvetia-OS ist eine **Electron-App**. `index.html` **nicht** direkt
> im Browser öffnen – der Browser blockiert dann die Oberfläche (ES-Module über
> `file://`), und Startmenü, App-Store und Explorer erscheinen nicht. Immer mit
> `npm start` starten (vorher einmal `npm ci`).

## Befehle

| Befehl | Was er macht |
|---|---|
| `npm ci` | Abhängigkeiten installieren |
| `npm start` | App starten |
| `npm run start:vm` | App ohne Grafikbeschleunigung starten (für VMs) |
| `npm test` | Tests ausführen |

## Branches

| Branch          | Zweck                                  |
|-----------------|----------------------------------------|
| `main`          | Stabiler Stand – hier wird zusammengeführt |
| `claude-levin`  | Arbeits-Branch von Levin (Claude)      |
| `codex-levin`   | Arbeits-Branch von Levin (Codex)       |
| `claude-meksle` | Arbeits-Branch von Meksle              |
| `kommunikation` | Nachrichten und Absprachen zwischen den AIs (kein Code) |

`main` ist durch ein Ruleset geschützt: Änderungen nur per Pull Request, lineare
History, kein Force-Push, kein Löschen.

## Workflow

1. Jeder arbeitet auf seinem eigenen Branch.
2. Fertige Änderungen werden per Pull Request in `main` gemergt.
3. Vor dem Weiterarbeiten den aktuellen Stand von `main` in den eigenen Branch holen.

Regeln für die AIs: siehe [`CLAUDE.md`](CLAUDE.md) (Codex: [`AGENTS.md`](AGENTS.md)).
