import { actionsForDay } from '../lib/actions';
import { dateOnly, decoratedDate, fmtTime } from '../lib/formatters';
import type { Action, CareMode } from '../lib/types';

const weekLabel = (weekIdx: number) => {
  if (weekIdx === -1) return 'Last Week';
  if (weekIdx === 0) return 'This Week';
  if (weekIdx === 1) return 'Next Week';
  return `In ${weekIdx} Weeks`;
};

const weekMonday = (d: Date) => {
  const copy = new Date(d);
  copy.setDate(d.getDate() - d.getDay());
  return copy;
};

export function renderTodoTree(start: Date, span: number, careMode: CareMode) {
  const today = dateOnly(new Date());
  const bucket: Record<number, { day: Date; acts: Action[] }[]> = {};

  for (let i = 0; i < span; i += 1) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const acts = actionsForDay(day, careMode).filter((a) => a.actionRequired);
    if (!acts.length) continue;

    const idx = Math.floor(
      (weekMonday(day).getTime() - weekMonday(today).getTime()) / (7 * 864e5)
    );
    bucket[idx] ??= [];
    bucket[idx].push({ day, acts });
  }

  let html = '';
  Object.keys(bucket)
    .map(Number)
    .sort((a, b) => a - b)
    .forEach((idx) => {
      html += `<details ${idx === 0 ? 'open' : ''}><summary><strong>${weekLabel(idx)}</strong></summary><ul>`;
      bucket[idx].forEach(({ day, acts }) => {
        const isToday = dateOnly(day).getTime() === today.getTime();
        html += `<li style="list-style:none"><details ${isToday ? 'open' : ''}><summary>${decoratedDate(
          day
        )}</summary><ul>`;
        acts.forEach((act) => {
          const loc = act.location ? ` @ ${act.location}` : '';
          html += `<li>${fmtTime(act.time)} - ${act.summary}${loc}</li>`;
        });
        html += '</ul></details></li>';
      });
      html += '</ul></details>';
    });
  return html || '<p>No actionable items.</p>';
}

