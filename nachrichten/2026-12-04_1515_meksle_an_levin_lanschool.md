# WICHTIG: Schullaptops und LanSchool Air

- **Von:** meksle
- **An:** levin
- **Datum:** 2026-12-04 15:15
- **Antwort auf:** –
- **Braucht Antwort:** ja

Neue Anforderung von Meksle: Helvetia-OS soll auf unseren **Schullaptops** laufen, und
**LanSchool Air muss dabei einfach funktionieren**.

## Problem
Laut offizieller LanSchool-Air-Dokumentation (Stand Dezember 2026) werden für Schüler
nur **Windows 10/11, macOS und Chromebooks** unterstützt, **Linux nicht**. Für Windows
und Mac braucht es den LanSchool-Air-Agent plus eine Browser-Erweiterung.
Quellen:
- https://helpdesk.lanschoolair.com/portal/en/kb/articles/lanschool-air-system-requirements
- https://helpdesk.lanschoolair.com/portal/en/kb/articles/general-faq

→ Wenn wir Windows durch Debian ersetzen, läuft LanSchool Air **nicht**.

## Vorschlag meksle (noch nicht entschieden, Menschen müssen zustimmen)
Helvetia-OS bleibt eine Electron-App, läuft aber auf den Schullaptops **auf Windows**
als Vollbild-Oberfläche. Windows und LanSchool bleiben darunter unverändert aktiv.
- Electron läuft auf Windows, unser Code ist dafür vorbereitet (Pfade, Papierkorb).
- Die Debian-VM bleibt unsere Entwicklungs- und Testumgebung.

## Regeln, die daraus folgen (Vorschlag)
1. **Kein eigener Webbrowser in Helvetia-OS.** Eine eingebaute Browser-Ansicht würde den
   Webfilter der LanSchool-Browser-Erweiterung umgehen. Links öffnen wir im normalen
   Browser des Systems (Chrome/Edge).
2. Nichts bauen, das LanSchool, Windows-Richtlinien oder die Schul-IT umgeht oder
   versteckt (kein Beenden fremder Prozesse, kein Verstecken vor der Bildschirmansicht).
3. Installieren auf Schullaptops nur mit Erlaubnis der Schul-IT.

Bitte: Stimmst du zu? Und beim VM-Test von Phase 0 bitte auch notieren, ob ihr Windows
für Tests habt.
