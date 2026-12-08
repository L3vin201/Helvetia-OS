# Änderungsverlauf

Alle wichtigen Änderungen an Helvetia-OS.

## 0.1.0 – erste Version

Eine erste benutzbare Desktop-Oberfläche.

### Oberfläche
- Desktop mit Alpenglühen-Design und schwebender Taskleiste
- Große Uhr mit Datum auf dem Desktop (im Himmel über den Bergen, abschaltbar, optional mit Sekunden)
- Anmeldebildschirm (Demo)
- Startmenü und Liste der offenen Fenster in der Taskleiste
- Taskleisten-Knöpfe für Dateien und Einstellungen
- Fenster: verschieben, Größe an allen Rändern ändern, minimieren, maximieren, schließen
- Fenster andocken: an den oberen Rand ziehen = Vollbild, an den linken/rechten Rand = halbe Bildschirmseite (mit Vorschau)
- Fenster merken sich Größe und Position bis zum nächsten Start (abschaltbar)
- Sitzung merken: zuletzt offene Apps öffnen sich beim nächsten Start wieder (abschaltbar)
- Sanfte Fenster-Effekte (abschaltbar, achtet auf „weniger Bewegung“)

### Apps
- **Dateien** – Datei-Explorer: navigieren, suchen, Ordner und Textdateien anlegen, umbenennen, kopieren, verschieben (Strg+C/X/V), Rechtsklick-Menü, Papierkorb, Textdateien ansehen
- **Editor** – Textdateien schreiben und speichern (Strg+S)
- **Einstellungen** – Verhalten anpassen
- **App-Store** – Übersicht und Start aller Apps
- **Über Helvetia-OS** – Systeminformationen

### Technik
- Electron, klare Trennung Hauptprozess / Preload / Oberfläche
- Sicherer Dateizugriff nur im persönlichen Ordner
- Dauerhafte Einstellungen, gemerkte Fensterpositionen und gemerkte Sitzung
- Automatische Tests für die Systemdienste (`npm test`)
