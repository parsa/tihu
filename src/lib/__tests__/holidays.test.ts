import { afterEach, describe, expect, it, vi } from 'vitest';

import { holidayOverrideAt, holidayOverridesForDay } from '../holidays';

const at = (year: number, month: number, day: number, hour = 12, minute = 0) =>
  new Date(year, month - 1, day, hour, minute);

const expectWindow = (
  dt: Date,
  expected: { name: string; parent: 'father' | 'mother'; start: Date; end: Date }
) => {
  const override = holidayOverrideAt(dt);
  expect(override?.name).toBe(expected.name);
  expect(override?.parent).toBe(expected.parent);
  expect(override?.start.getTime()).toBe(expected.start.getTime());
  expect(override?.end.getTime()).toBe(expected.end.getTime());
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('holiday custody overrides', () => {
  it('creates fixed-date birthday overrides', () => {
    expectWindow(at(2025, 1, 26), {
      name: "Father's Birthday",
      parent: 'father',
      start: at(2025, 1, 26, 8, 30),
      end: at(2025, 1, 26, 17, 30)
    });

    expectWindow(at(2025, 6, 13), {
      name: "Mother's Birthday",
      parent: 'mother',
      start: at(2025, 6, 13, 8, 30),
      end: at(2025, 6, 13, 17, 30)
    });
  });

  it("assigns Mother's Day and Father's Day to the named parent", () => {
    expectWindow(at(2025, 5, 11), {
      name: "Mother's Day",
      parent: 'mother',
      start: at(2025, 5, 11, 8, 30),
      end: at(2025, 5, 11, 17, 30)
    });

    expectWindow(at(2025, 6, 15), {
      name: "Father's Day",
      parent: 'father',
      start: at(2025, 6, 15, 8, 30),
      end: at(2025, 6, 15, 17, 30)
    });
  });

  it('uses parity ownership for alternating fixed-date holidays', () => {
    expect(holidayOverrideAt(at(2024, 7, 4))?.parent).toBe('father');
    expect(holidayOverrideAt(at(2025, 7, 4))?.parent).toBe('mother');
    expect(holidayOverrideAt(at(2024, 10, 31))?.parent).toBe('father');
    expect(holidayOverrideAt(at(2025, 10, 31))?.parent).toBe('mother');
  });

  it('makes Labor Day weekend run from Friday morning through Monday afternoon', () => {
    expect(holidayOverrideAt(at(2026, 9, 4, 8, 29))).toBeNull();
    expectWindow(at(2026, 9, 4, 8, 30), {
      name: 'Labor Day Weekend',
      parent: 'mother',
      start: at(2026, 9, 4, 8, 30),
      end: at(2026, 9, 7, 17, 30)
    });
    expect(holidayOverrideAt(at(2026, 9, 7, 17, 29))?.name).toBe('Labor Day Weekend');
    expect(holidayOverrideAt(at(2026, 9, 7, 17, 30))).toBeNull();
  });

  it('assigns Thanksgiving by parity on the fourth Thursday of November', () => {
    expectWindow(at(2025, 11, 27), {
      name: 'Thanksgiving',
      parent: 'father',
      start: at(2025, 11, 27, 8, 30),
      end: at(2025, 11, 27, 17, 30)
    });
  });

  it("creates Christmas and New Year's multi-day windows", () => {
    expectWindow(at(2024, 12, 24, 9), {
      name: 'Christmas',
      parent: 'mother',
      start: at(2024, 12, 24, 8, 30),
      end: at(2024, 12, 25, 17, 30)
    });
    expect(holidayOverrideAt(at(2024, 12, 25, 17, 30))).toBeNull();

    expectWindow(at(2025, 1, 1, 12), {
      name: "New Year's",
      parent: 'father',
      start: at(2024, 12, 31, 8, 30),
      end: at(2025, 1, 1, 17, 30)
    });
    expect(holidayOverrideAt(at(2025, 1, 1, 17, 30))).toBeNull();
  });

  it("lets Tihu's Birthday control when it lands on Father's Day", () => {
    expectWindow(at(2027, 6, 20), {
      name: "Tihu's Birthday",
      parent: 'mother',
      start: at(2027, 6, 20, 8, 30),
      end: at(2027, 6, 20, 17, 30)
    });
  });

  it('finds Nowrouz dynamically from the Persian calendar', () => {
    const expectedDates = [
      [2024, 3, 20],
      [2025, 3, 21],
      [2026, 3, 21],
      [2027, 3, 21],
      [2028, 3, 20],
      [2029, 3, 20],
      [2030, 3, 21]
    ] as const;

    expectedDates.forEach(([year, month, day]) => {
      expectWindow(at(year, month, day), {
        name: 'Nowrouz',
        parent: year % 2 === 0 ? 'father' : 'mother',
        start: at(year, month, day, 8, 30),
        end: at(year, month, day, 17, 30)
      });
    });
  });

  it('finds Yalda Eve dynamically from the Persian calendar', () => {
    expectWindow(at(2024, 12, 20), {
      name: 'Yalda Eve',
      parent: 'mother',
      start: at(2024, 12, 20, 8, 30),
      end: at(2024, 12, 20, 17, 30)
    });
  });

  it('returns overrides that overlap the requested local day', () => {
    const names = holidayOverridesForDay(at(2025, 1, 1, 0)).map((override) => override.name);

    expect(names).toContain("New Year's");
  });

  it('reuses computed holiday years across repeated timeline lookups', async () => {
    vi.resetModules();
    const formatSpy = vi.spyOn(Intl.DateTimeFormat.prototype, 'formatToParts');
    const holidays = await import('../holidays');

    holidays.holidayOverrideAt(at(2026, 5, 1));
    const callsAfterFirstLookup = formatSpy.mock.calls.length;
    holidays.holidayOverrideAt(at(2026, 5, 1, 1));

    expect(callsAfterFirstLookup).toBeGreaterThan(0);
    expect(formatSpy.mock.calls).toHaveLength(callsAfterFirstLookup);
  });
});
