// Seat arithmetic, free of server-only imports so the browser can use it too.

// { used, seats, left, full } from the overview's numbers.
export function seatSummary(seatsUsed, seats) {
  const used = Number(seatsUsed) || 0;
  const total = Math.max(Number(seats) || 0, 0);
  const left = Math.max(total - used, 0);
  return { used, seats: total, left, full: left === 0 };
}
