import type { Parent } from './types';

export interface HolidayOverride {
  name: string;
  start: Date;
  end: Date;
  parent: Parent;
}

interface PrioritizedHolidayOverride extends HolidayOverride {
  priority: number;
}

const persianFormatter = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
  month: 'numeric',
  day: 'numeric'
});

const MORNING = { h: 8, m: 30 };
const EVENING = { h: 17, m: 30 };

const alternatingParent = (year: number, evenParent: Parent): Parent => {
  if (year % 2 === 0) return evenParent;
  return evenParent === 'father' ? 'mother' : 'father';
};

const dateAt = (day: Date, time: { h: number; m: number }) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.h, time.m);

const sameLocalDate = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const addDays = (day: Date, days: number) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);

const nthWeekdayOfMonth = (year: number, month: number, weekday: number, nth: number) => {
  const first = new Date(year, month, 1);
  const offset = (weekday - first.getDay() + 7) % 7;
  return new Date(year, month, 1 + offset + (nth - 1) * 7);
};

const laborDay = (year: number) => nthWeekdayOfMonth(year, 8, 1, 1);
const thanksgiving = (year: number) => nthWeekdayOfMonth(year, 10, 4, 4);
const mothersDay = (year: number) => nthWeekdayOfMonth(year, 4, 0, 2);
const fathersDay = (year: number) => nthWeekdayOfMonth(year, 5, 0, 3);

const persianMonthDay = (day: Date) => {
  const parts = persianFormatter.formatToParts(day);
  return {
    month: Number(parts.find((part) => part.type === 'month')?.value),
    day: Number(parts.find((part) => part.type === 'day')?.value)
  };
};

const gregorianDateForPersianDate = (year: number, month: number, day: number) => {
  for (let monthIndex = 0; monthIndex < 12; monthIndex += 1) {
    for (let date = 1; date <= 31; date += 1) {
      const candidate = new Date(year, monthIndex, date, 12);
      if (candidate.getMonth() !== monthIndex) continue;
      const persian = persianMonthDay(candidate);
      if (persian.month === month && persian.day === day) {
        return new Date(year, monthIndex, date);
      }
    }
  }
  throw new Error(`Unable to find Persian ${month}/${day} in ${year}`);
};

const nowrouz = (year: number) => gregorianDateForPersianDate(year, 1, 1);
const yaldaEve = (year: number) => gregorianDateForPersianDate(year, 9, 30);
const holidaysByYear = new Map<number, PrioritizedHolidayOverride[]>();

const holiday = (
  name: string,
  parent: Parent,
  startDay: Date,
  endDay = startDay,
  priority = 0
): PrioritizedHolidayOverride => ({
  name,
  parent,
  start: dateAt(startDay, MORNING),
  end: dateAt(endDay, EVENING),
  priority
});

const buildHolidaysForYear = (year: number): PrioritizedHolidayOverride[] => {
  const fathersDayDate = fathersDay(year);
  const tihuBirthday = new Date(year, 5, 20);
  const labor = laborDay(year);
  const newYearsStart = new Date(year, 11, 31);

  const holidays: PrioritizedHolidayOverride[] = [
    holiday('Nowrouz', alternatingParent(year, 'father'), nowrouz(year)),
    holiday("Father's Birthday", 'father', new Date(year, 0, 26)),
    holiday("Mother's Day", 'mother', mothersDay(year)),
    holiday("Mother's Birthday", 'mother', new Date(year, 5, 13)),
    holiday(
      "Tihu's Birthday",
      alternatingParent(year, 'father'),
      tihuBirthday,
      tihuBirthday,
      1
    ),
    holiday('Independence Day', alternatingParent(year, 'father'), new Date(year, 6, 4)),
    holiday(
      'Labor Day Weekend',
      alternatingParent(year, 'mother'),
      addDays(labor, -3),
      labor
    ),
    holiday('Halloween', alternatingParent(year, 'father'), new Date(year, 9, 31)),
    holiday('Thanksgiving', alternatingParent(year, 'mother'), thanksgiving(year)),
    holiday('Yalda Eve', alternatingParent(year, 'mother'), yaldaEve(year)),
    holiday('Christmas', alternatingParent(year, 'mother'), new Date(year, 11, 24), new Date(year, 11, 25)),
    holiday("New Year's", alternatingParent(year, 'father'), newYearsStart, addDays(newYearsStart, 1))
  ];

  if (!sameLocalDate(fathersDayDate, tihuBirthday)) {
    holidays.push(holiday("Father's Day", 'father', fathersDayDate));
  }

  return holidays;
};

const holidaysForYear = (year: number): PrioritizedHolidayOverride[] => {
  const cached = holidaysByYear.get(year);
  if (cached) return cached;

  const holidays = buildHolidaysForYear(year);
  holidaysByYear.set(year, holidays);
  return holidays;
};

const overlapsDay = (override: HolidayOverride, day: Date) => {
  const startOfDay = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const endOfDay = addDays(startOfDay, 1);
  return override.start < endOfDay && override.end > startOfDay;
};

const byStartThenPriority = (a: PrioritizedHolidayOverride, b: PrioritizedHolidayOverride) =>
  a.start.getTime() - b.start.getTime() || b.priority - a.priority;

export function holidayOverridesForDay(day: Date): HolidayOverride[] {
  const year = day.getFullYear();
  return [year - 1, year, year + 1]
    .flatMap((candidateYear) => holidaysForYear(candidateYear))
    .filter((override) => overlapsDay(override, day))
    .sort(byStartThenPriority)
    .map(({ name, start, end, parent }) => ({ name, start, end, parent }));
}

export function holidayOverrideAt(dt: Date): HolidayOverride | null {
  const active = holidayOverridesForDay(dt)
    .filter((override) => dt >= override.start && dt < override.end)
    .sort(byStartThenPriority);
  return active[0] ?? null;
}
