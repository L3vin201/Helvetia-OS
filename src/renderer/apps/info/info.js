// App „Über Helvetia-OS“: zeigt Version und Systeminformationen.
const app = {
  id: 'info',
  name: 'Über Helvetia-OS',
  icon: 'apps/info/icon.svg',
  description: 'Version und Systeminformationen von Helvetia-OS.',
  category: 'System',
  window: { width: 460, height: 420 },
  singleInstance: true,

  mount(container, { system }) {
    container.classList.add('app-info');

    const heading = document.createElement('h1');
    heading.textContent = 'Helvetia-OS';
    const status = document.createElement('p');
    status.textContent = 'Lade Systeminformationen …';
    const table = document.createElement('dl');
    container.append(heading, status, table);

    let active = true;
    system
      .getInfo()
      .then((info) => {
        if (!active) return;
        status.remove();
        const rows = [
          ['Version', info.version],
          ['Rechnername', info.hostname],
          ['System', `${info.platform} ${info.release} (${info.arch})`],
          ['Prozessoren', String(info.cpus)],
          ['Arbeitsspeicher', `${formatBytes(info.freeMemoryBytes)} frei von ${formatBytes(info.totalMemoryBytes)}`],
          ['Laufzeit', formatDuration(info.uptimeSeconds)],
          ['Electron', info.electron],
          ['Node.js', info.node],
          ['Chromium', info.chrome],
        ];
        for (const [label, value] of rows) {
          const dt = document.createElement('dt');
          dt.textContent = label;
          const dd = document.createElement('dd');
          dd.textContent = value;
          table.append(dt, dd);
        }
      })
      .catch((error) => {
        if (!active) return;
        console.error('Systeminformationen nicht verfügbar:', error);
        status.textContent = 'Systeminformationen konnten nicht geladen werden.';
      });

    return () => {
      active = false;
    };
  },
};

function formatBytes(bytes) {
  return `${(bytes / 1024 ** 3).toLocaleString('de-CH', { maximumFractionDigits: 1 })} GB`;
}

function formatDuration(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  return hours > 0 ? `${hours} Std. ${minutes} Min.` : `${minutes} Min.`;
}

export default app;
