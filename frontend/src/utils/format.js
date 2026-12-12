export function formatDate(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const UNITS = [
  ['minute', 60],
  ['hour', 3600],
  ['day', 86400],
  ['week', 604800],
  ['month', 2629800],
  ['year', 31557600],
];

// "just now", "5 minutes ago", "yesterday", "3 weeks ago"...
export function formatRelative(value) {
  const seconds = (new Date(value).getTime() - Date.now()) / 1000;
  const abs = Math.abs(seconds);
  if (abs < 60) return 'just now';

  let [unit, size] = UNITS[0];
  for (const [u, s] of UNITS) {
    if (abs >= s) [unit, size] = [u, s];
  }
  return relative.format(Math.round(seconds / size), unit);
}
