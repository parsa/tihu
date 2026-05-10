import { actionsForDay } from '../lib/actions';
import { decoratedDate, fmtTime } from '../lib/formatters';
import type { CareMode } from '../lib/types';

export function renderAgenda(start: Date, span: number, careMode: CareMode) {
  let html =
    '<table class="agenda"><thead><tr><th>Date</th><th>Time</th><th>Action</th><th>Where</th><th>Notes</th></tr></thead><tbody>';
  let zebra = 0;

  for (let i = 0; i < span; i += 1) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const acts = actionsForDay(day, careMode);
    if (!acts.length) continue;

    acts.forEach((act, idx) => {
      const cls = `day-alt-${zebra}${idx === 0 ? ' first-of-day' : ''}`;
      html += `<tr class="${cls}">`;
      if (idx === 0) {
        html += `<td rowspan="${acts.length}">${decoratedDate(day)}</td>`;
      }
      html += `<td>${fmtTime(act.time)}</td>`;
      html += `<td>${act.summary}</td>`;
      html += `<td>${act.location ?? ''}</td>`;
      html += `<td>${act.notes ?? ''}</td>`;
      html += '</tr>';
    });

    zebra ^= 1;
  }

  return `${html}</tbody></table>`;
}

