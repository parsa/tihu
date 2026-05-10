import { CARE_COLOR, DROP_TIME, EXCHANGE_TIME, PICK_TIME } from '../lib/constants';
import { holidayOverridesForDay } from '../lib/holidays';
import { caregiverAt } from '../lib/rules';
import { dateOnly, fmtTime, fmtTimelineDate } from '../lib/formatters';
import type { CareMode, Caretaker, TimeOfDay } from '../lib/types';

interface TimelineSegment {
  start: Date;
  end: Date;
  who: Caretaker;
}

const labelFor = (who: Caretaker) => {
  if (who === 'father') return 'Father';
  if (who === 'mother') return 'Mother';
  return 'Daycare';
};

const minuteOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes();

const timeLabel = (day: Date, d: Date) => {
  const endOfDay = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
  return d.getTime() === endOfDay.getTime() ? '24:00' : fmtTime(d);
};

const timeOnDay = (day: Date, time: TimeOfDay) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.h, time.m);

const addTransition = (points: Date[], point: Date, start: Date, end: Date) => {
  if (point > start && point < end) {
    points.push(point);
  }
};

const timelineSegmentsForDay = (day: Date, careMode: CareMode): TimelineSegment[] => {
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const end = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
  const points = [start, end];

  [DROP_TIME, EXCHANGE_TIME, PICK_TIME].forEach((time) => addTransition(points, timeOnDay(day, time), start, end));
  holidayOverridesForDay(day).forEach((override) => {
    addTransition(points, override.start, start, end);
    addTransition(points, override.end, start, end);
  });

  const uniquePoints = Array.from(new Map(points.map((point) => [point.getTime(), point])).values()).sort(
    (a, b) => a.getTime() - b.getTime()
  );

  const segments: TimelineSegment[] = [];
  for (let i = 0; i < uniquePoints.length - 1; i += 1) {
    const segment = {
      start: uniquePoints[i],
      end: uniquePoints[i + 1],
      who: caregiverAt(uniquePoints[i], careMode)
    };
    const last = segments.at(-1);
    if (last?.who === segment.who) {
      last.end = segment.end;
    } else {
      segments.push(segment);
    }
  }
  return segments;
};

const renderSegment = (day: Date, segment: TimelineSegment) => {
  const durationMinutes = (segment.end.getTime() - segment.start.getTime()) / 60000;
  const basis = ((durationMinutes / 1440) * 100).toFixed(4);
  const label = `${labelFor(segment.who)} ${timeLabel(day, segment.start)}-${timeLabel(day, segment.end)}`;
  return `<div class="timeline-segment ${
    CARE_COLOR[segment.who]
  }" style="flex-basis:${basis}%" title="${label}" aria-label="${label}"></div>`;
};

const formatMinute = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

export function bindTimelineHover(mount: HTMLElement) {
  mount.addEventListener('pointermove', (event) => {
    const bar = (event.target as Element | null)?.closest('.timeline-bar') as HTMLElement | null;
    if (!bar) return;
    const timeline = bar.closest('.timeline') as HTMLElement | null;
    if (!timeline) return;

    const rect = bar.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const minute = Math.round(ratio * 1440);
    const label = timeline.querySelector('.timeline-hover-time');

    timeline.style.setProperty('--hover-x', `${(ratio * 100).toFixed(2)}%`);
    timeline.classList.add('hovering');
    if (label) {
      label.textContent = formatMinute(Math.min(minute, 1439));
    }
  });

  mount.addEventListener('pointerleave', (event) => {
    const timeline = event.target instanceof Element ? event.target.closest('.timeline') : null;
    if (timeline instanceof HTMLElement) {
      timeline.classList.remove('hovering');
    }
  }, true);
}

export function renderTimeline(start: Date, span: number, careMode: CareMode) {
  const now = new Date();
  const todayMS = dateOnly(now).getTime();
  let html =
    '<table class="timeline"><thead><tr><th>Date</th><th><div class="timeline-scale"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span><span class="timeline-hover-time"></span></div></th></tr></thead><tbody>';

  for (let i = 0; i < span; i += 1) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const isToday = dateOnly(day).getTime() === todayMS;
    const segments = timelineSegmentsForDay(day, careMode).map((segment) => renderSegment(day, segment)).join('');
    const nowMarker = isToday
      ? `<span class="now-marker" style="left:${((minuteOfDay(now) / 1440) * 100).toFixed(4)}%"></span>`
      : '';
    html += `<tr><th>${fmtTimelineDate(
      day
    )}</th><td><div class="timeline-bar">${segments}${nowMarker}<span class="timeline-hover-guide"></span></div></td></tr>`;
  }
  return `${html}</tbody></table>`;
}

