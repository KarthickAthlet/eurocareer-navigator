// Dates are stored as YYYY-MM-DD. They are shown the European way, "Wed 16 Dec 2026",
// built by hand so the server and every browser produce the same text.
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const isoDay = /^(\d{4})-(\d{2})-(\d{2})/;

function utcDay(value: string): number | null {
  const match = isoDay.exec(value);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const time = Date.UTC(year, month - 1, day);
  const check = new Date(time);
  return check.getUTCMonth() === month - 1 && check.getUTCDate() === day ? time : null;
}

export function formatDay(value: string): string {
  const time = utcDay(value);
  if (time === null) return value;
  const date = new Date(time);
  return `${weekdays[date.getUTCDay()]} ${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function daysFrom(today: string, value: string): number | null {
  const from = utcDay(today);
  const to = utcDay(value);
  return from === null || to === null ? null : Math.round((to - from) / 86400000);
}

export function relativeDay(today: string, value: string): string | null {
  const days = daysFrom(today, value);
  if (days === null) return null;
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

export function localToday(now = new Date()): string {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('-');
}
