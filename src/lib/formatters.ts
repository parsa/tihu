const weekdayFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const longFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'long',
  day: 'numeric',
  year: 'numeric'
});

export const pad = (n: number) => String(n).padStart(2, '0');

export const fmtDateISO = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const fmtWeekday = (d: Date) => weekdayFormatter.format(d);

export const fmtTime = (d: Date) =>
  d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

export const fmtLongDate = (d: Date) => longFormatter.format(d);

export const dateOnly = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export function relDay(day: Date, today = dateOnly(new Date())): string {
  const diff = Math.round((dateOnly(day).getTime() - today.getTime()) / 864e5);
  if (diff === -1) return 'Yesterday';
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff <= -7 && diff >= -13) {
    return `Last ${day.toLocaleDateString('en-US', { weekday: 'long' })}`;
  }
  if (diff >= 2 && diff <= 6) {
    return day.toLocaleDateString('en-US', { weekday: 'long' });
  }
  if (diff >= 7 && diff <= 13) {
    return `Next ${day.toLocaleDateString('en-US', { weekday: 'long' })}`;
  }
  return day.toLocaleDateString('en-US', { weekday: 'long' });
}

export function decoratedDate(day: Date): string {
  const tag = relDay(day);
  const interesting =
    tag === 'Yesterday' ||
    tag === 'Today' ||
    tag === 'Tomorrow' ||
    tag.startsWith('Last ') ||
    tag.startsWith('Next ');
  return interesting ? `${fmtLongDate(day)} (${tag})` : fmtLongDate(day);
}

export const formatDateICS = (d: Date) =>
  `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(
    d.getMinutes()
  )}${pad(d.getSeconds())}`;

export const fmtTimelineDate = (d: Date) =>
  `${weekdayFormatter.format(d)}, ${d.toLocaleString('en-US', {
    month: 'short'
  })} ${d.getDate()}, ${d.getFullYear()}`;

