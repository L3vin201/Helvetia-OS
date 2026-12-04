// Oberfläche (Renderer). Läuft im Browser-Kontext ohne Node.js.
// Zugriff auf freigegebene Funktionen nur über window.helvetia (siehe preload.js).

const clocks = document.querySelectorAll('.desktop-clock, .login-clock');
const loginDate = document.querySelector('.login-date');
const clockFormat = new Intl.DateTimeFormat('de-CH', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const dateFormat = new Intl.DateTimeFormat('de-CH', { dateStyle: 'full' });

function updateClock() {
  const now = new Date();
  const time = clockFormat.format(now);
  for (const clock of clocks) {
    clock.textContent = time;
    clock.dateTime = time;
  }
  loginDate.textContent = dateFormat.format(now);

  const millisecondsIntoMinute = now.getSeconds() * 1000 + now.getMilliseconds();
  window.setTimeout(updateClock, 60_000 - millisecondsIntoMinute);
}

updateClock();
