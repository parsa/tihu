import {
  DAYCARE_LOC,
  DROP_TIME,
  EXCHANGE_TIME,
  LIBRARY_LOC,
  PICK_TIME,
  WORKDAYS
} from './constants';
import { fmtTime } from './formatters';
import { holidayOverridesForDay, type HolidayOverride } from './holidays';
import {
  custodyParent,
  custodyParentAt,
  isExchangeDay,
  regularCustodyParentAt,
  timeObjToDate
} from './rules';
import type { Action, CareMode, Parent } from './types';

export const mkAct = (action: Partial<Action>, required = true): Action => ({
  summary: '-',
  location: '',
  notes: '',
  ...action,
  actionRequired: required
});

const parentLabel = (parent: Parent) => (parent === 'mother' ? 'Mother' : 'Father');

const dateLabel = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const windowLabel = (override: HolidayOverride) =>
  `${dateLabel(override.start)} ${fmtTime(override.start)}-${dateLabel(override.end)} ${fmtTime(
    override.end
  )}`;

const activeOverrideAt = (overrides: HolidayOverride[], dt: Date) =>
  overrides.find((override) => dt >= override.start && dt < override.end) ?? null;

const boundaryOverrideAt = (overrides: HolidayOverride[], dt: Date) =>
  overrides.find(
    (override) => override.start.getTime() === dt.getTime() || override.end.getTime() === dt.getTime()
  ) ?? null;

const holidayMatchesRegularSchedule = (override: HolidayOverride) => {
  const checkpoints = [override.start, new Date(override.end.getTime() - 1)];
  const day = new Date(override.start.getFullYear(), override.start.getMonth(), override.start.getDate());

  while (day < override.end) {
    const exchange = timeObjToDate(day, EXCHANGE_TIME);
    if (exchange > override.start && exchange < override.end) {
      checkpoints.push(exchange);
    }
    day.setDate(day.getDate() + 1);
  }

  return checkpoints.every((checkpoint) => regularCustodyParentAt(checkpoint) === override.parent);
};

const holidayNoteForDay = (day: Date, override: HolidayOverride) => {
  const startOfDay = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const time = override.start > startOfDay ? override.start : startOfDay;
  const notes = holidayMatchesRegularSchedule(override)
    ? `Holiday custody: ${override.name}, ${parentLabel(override.parent)} (no schedule change)`
    : `Holiday custody: ${override.name}, ${parentLabel(override.parent)} (${windowLabel(override)})`;

  return mkAct(
    {
      date: day,
      time,
      summary: '-',
      location: '',
      notes
    },
    false
  );
};

const exchangeAct = (
  day: Date,
  time: Date,
  fromParent: Parent,
  toParent: Parent
) =>
  mkAct({
    date: day,
    time,
    summary: fromParent === 'mother' ? 'Pick up Tihu' : 'Drop off Tihu',
    location: LIBRARY_LOC,
    notes: `Exchange: ${parentLabel(fromParent)} -> ${parentLabel(toParent)}`
  });

const holidayBoundaryExchangeActs = (day: Date, override: HolidayOverride): Action[] => {
  const acts: Action[] = [];
  const startOfDay = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const endOfDay = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);

  if (override.start >= startOfDay && override.start < endOfDay) {
    const parentBeforeStart = custodyParentAt(new Date(override.start.getTime() - 1));
    if (parentBeforeStart !== override.parent) {
      acts.push(exchangeAct(day, override.start, parentBeforeStart, override.parent));
    }
  }

  if (override.end >= startOfDay && override.end < endOfDay) {
    const parentAfterEnd = custodyParentAt(override.end);
    if (parentAfterEnd !== override.parent) {
      acts.push(exchangeAct(day, override.end, override.parent, parentAfterEnd));
    }
  }

  return acts;
};

export function actionsForDay(day: Date, careMode: CareMode): Action[] {
  const acts: Action[] = [];
  const parent = custodyParent(day);
  const working = WORKDAYS.has(day.getDay());
  const holidayOverrides = holidayOverridesForDay(day);

  holidayOverrides.forEach((override) => acts.push(holidayNoteForDay(day, override)));
  holidayOverrides.forEach((override) => acts.push(...holidayBoundaryExchangeActs(day, override)));

  const daycareExchange = working && careMode === 'daycare' && isExchangeDay(day);
  const showRoutineDaycare = working && careMode === 'daycare' && parent === 'father';

  if (showRoutineDaycare) {
    const dropLoc = DAYCARE_LOC;
    const dropTime = timeObjToDate(day, DROP_TIME);
    const dropSuppressed = !!activeOverrideAt(holidayOverrides, dropTime);
    if (!dropSuppressed) {
      acts.push(
        mkAct({
          date: day,
          time: dropTime,
          summary: 'Drop off Tihu',
          location: dropLoc,
          notes: 'Daycare care'
        })
      );
    }
    let pickTime: Date | null = null;
    if (!daycareExchange) {
      pickTime = timeObjToDate(day, PICK_TIME);
    }
    if (pickTime) {
      if (!dropSuppressed && !activeOverrideAt(holidayOverrides, pickTime)) {
        acts.push(
          mkAct({
            date: day,
            time: pickTime,
            summary: 'Pick up Tihu',
            location: dropLoc,
            notes: 'Daycare care'
          })
        );
      }
    }
  }

  if (isExchangeDay(day)) {
    const base = {
      date: day,
      time: timeObjToDate(day, EXCHANGE_TIME)
    };
    if (activeOverrideAt(holidayOverrides, base.time) || boundaryOverrideAt(holidayOverrides, base.time)) {
      return acts;
    }
    const newCustodian = parent === 'mother' ? 'father' : 'mother';
    const direction = `${parent === 'mother' ? 'Mother' : 'Father'} -> ${
      newCustodian === 'mother' ? 'Mother' : 'Father'
    }`;
    acts.push(
      mkAct({
        ...base,
        summary: daycareExchange ? 'Pick up Tihu' : parent === 'mother' ? 'Pick up Tihu' : 'Drop off Tihu',
        location: daycareExchange ? DAYCARE_LOC : LIBRARY_LOC,
        notes: `Exchange: ${direction}`
      })
    );
  }

  if (!acts.length) {
    acts.push(
      mkAct(
        {
          date: day,
          time: timeObjToDate(day, { h: 0, m: 0 }),
          summary: '-',
          location: '',
          notes: `${custodyParent(day) === 'mother' ? 'Mother' : 'Father'} all day`
        },
        false
      )
    );
  }

  return acts;
}

