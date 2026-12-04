// Anzeige-Hilfen für den Datei-Explorer.
export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toLocaleString('de-CH', { maximumFractionDigits: 1 })} ${units[unit]}`;
}

export function formatDate(ms) {
  if (!ms) return '';
  return new Intl.DateTimeFormat('de-CH', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ms));
}

// Pfad "a/b/c" → Segmente [{ name, path }] inklusive Startpunkt für die Brotkrumen-Leiste.
export function breadcrumbs(path, homeLabel) {
  const crumbs = [{ name: homeLabel, path: '' }];
  let current = '';
  for (const part of path.split('/').filter(Boolean)) {
    current = current ? `${current}/${part}` : part;
    crumbs.push({ name: part, path: current });
  }
  return crumbs;
}
