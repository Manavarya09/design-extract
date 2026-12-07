// Queue wording, safe to import from the browser (rate-limit.js is server only).

// One line for a 429 body: "You would be 3rd in line (5 waiting)."
export function queueLine(queue) {
  if (!queue?.position) return '';
  const n = queue.position;
  const th = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
  const waiting = queue.size ? ` (${queue.size} waiting)` : '';
  const note = queue.lane > 0 ? '' : ' Pro runs go ahead of free ones.';
  return `You would be ${n}${th} in line${waiting}.${note}`;
}
