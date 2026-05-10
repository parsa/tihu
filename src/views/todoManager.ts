import { actionsForDay } from '../lib/actions';
import { fmtDateISO, fmtTime, fmtWeekday } from '../lib/formatters';
import type { CareMode } from '../lib/types';

export const renderTodoManager = (start: Date, span: number, careMode: CareMode) => {
  const lines: string[] = [];
  for (let i = 0; i < span; i += 1) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const acts = actionsForDay(day, careMode).filter((a) => a.actionRequired);
    if (!acts.length) continue;

    lines.push(`# ${fmtDateISO(day)} ${fmtWeekday(day)}`);
    acts.forEach((act) => {
      const loc = act.location ? ` @ ${act.location}` : '';
      lines.push(`${fmtTime(act.time)} ${act.summary}${loc}`);
    });
    lines.push('');
  }
  return lines.join('\n');
};

