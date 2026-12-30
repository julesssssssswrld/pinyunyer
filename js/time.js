export const MIDNIGHT = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();

// ?test starts the countdown 10 seconds before midnight
export function targetTime(search, now) {
  return new URLSearchParams(search).has('test') ? now + 10000 : MIDNIGHT;
}

export function formatCountdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(' : ');
}
