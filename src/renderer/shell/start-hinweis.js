// Klassisches Skript (kein ES-Modul), damit es auch dann läuft, wenn der Browser die
// modulbasierte Oberfläche nicht geladen hat. Prüft kurz nach dem Laden, ob die Shell
// gestartet ist. Wenn nicht, erklärt es verständlich, wie Helvetia-OS gestartet wird.
(function () {
  function zeigeHinweis() {
    if (window.__helvetiaShellReady) return; // alles gut, Shell läuft
    if (document.getElementById('start-hinweis')) return;

    var inElectron = typeof window.helvetia !== 'undefined';
    var box = document.createElement('div');
    box.id = 'start-hinweis';
    box.className = 'start-hinweis';

    var titel = document.createElement('h1');
    titel.textContent = 'Helvetia-OS konnte die Oberfläche nicht laden';

    var text = document.createElement('p');
    text.textContent = inElectron
      ? 'Die Oberfläche wurde nicht vollständig geladen. Bitte die App neu starten.'
      : 'Helvetia-OS ist eine Electron-App und lässt sich nicht durch direktes Öffnen dieser '
        + 'Datei im Browser starten – der Browser blockiert dabei die Oberfläche.';

    box.append(titel, text);

    if (!inElectron) {
      var anleitung = document.createElement('p');
      anleitung.className = 'start-hinweis-code';
      anleitung.textContent = 'npm install\u000Anpm start';
      var hinweis = document.createElement('p');
      hinweis.className = 'start-hinweis-klein';
      hinweis.textContent = 'Im entpackten Ordner im Terminal ausführen. Details stehen in der README.';
      box.append(anleitung, hinweis);
    }

    (document.body || document.documentElement).append(box);
  }

  // Der Shell-Start (ES-Modul) läuft verzögert; kurz warten, dann prüfen.
  if (document.readyState === 'complete') setTimeout(zeigeHinweis, 400);
  else window.addEventListener('load', function () { setTimeout(zeigeHinweis, 400); });
})();
