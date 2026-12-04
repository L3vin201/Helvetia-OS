// Oberfläche (Renderer). Läuft im Browser-Kontext ohne Node.js.
// Zugriff auf freigegebene Funktionen nur über window.helvetia (siehe preload.js).

const clock = document.querySelector('.desktop-clock');
const clockFormat = new Intl.DateTimeFormat('de-CH', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function updateClock() {
  const now = new Date();
  const time = clockFormat.format(now);
  clock.textContent = time;
  clock.dateTime = time;

  const millisecondsIntoMinute = now.getSeconds() * 1000 + now.getMilliseconds();
  window.setTimeout(updateClock, 60_000 - millisecondsIntoMinute);
}

updateClock();
