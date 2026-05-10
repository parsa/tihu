import {
  ANCHOR_MONDAY,
  DROP_TIME,
  EXCHANGE_TIME,
  EXCHANGE_WEEKDAYS,
  PICK_TIME,
  WORKDAYS
} from './constants';
import { holidayOverrideAt } from './holidays';
import type { CareMode, Caretaker, Parent, TimeOfDay } from './types';

export const weekParity = (day: Date) => {
  const monday = new Date(day);
  monday.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  const deltaWeeks = Math.floor((monday.getTime() - ANCHOR_MONDAY.getTime()) / (7 * 864e5));
  return deltaWeeks & 1;
};

export const custodyParent = (day: Date): Parent => {
  const parity = weekParity(day);
  const wd = day.getDay();
  const fatherWeek = parity === 0;
  if (wd === 1 || wd === 2) return fatherWeek ? 'father' : 'mother';
  if (wd === 3 || wd === 4) return fatherWeek ? 'mother' : 'father';
  return fatherWeek ? 'father' : 'mother';
};

export const isExchangeDay = (day: Date) => EXCHANGE_WEEKDAYS.has(day.getDay());

export const timeObjToDate = (day: Date, t: TimeOfDay) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), t.h, t.m);

export const regularCustodyParentAt = (dt: Date): Parent => {
  const day = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const parentAM = custodyParent(day);
  const exchT = timeObjToDate(day, EXCHANGE_TIME);

  return isExchangeDay(day) && dt >= exchT
    ? parentAM === 'father'
      ? 'mother'
      : 'father'
    : parentAM;
};

export const custodyParentAt = (dt: Date): Parent => {
  const holiday = holidayOverrideAt(dt);
  if (holiday) return holiday.parent;

  return regularCustodyParentAt(dt);
};

export function caregiverAt(dt: Date, careMode: CareMode): Caretaker {
  const day = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const parentAM = custodyParent(day);
  const isWork = WORKDAYS.has(day.getDay());
  const exchT = timeObjToDate(day, EXCHANGE_TIME);
  const holiday = holidayOverrideAt(dt);

  if (holiday) return holiday.parent;

  const parentNow =
    isExchangeDay(day) && dt >= exchT ? (parentAM === 'father' ? 'mother' : 'father') : parentAM;

  if (isWork && careMode === 'daycare') {
    const drop = timeObjToDate(day, DROP_TIME);
    const pick = timeObjToDate(day, isExchangeDay(day) ? EXCHANGE_TIME : PICK_TIME);
    if (dt >= drop && dt < pick) {
      return 'daycare';
    }
  }

  return parentNow;
}

