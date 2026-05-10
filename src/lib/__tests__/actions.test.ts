import { describe, expect, it } from 'vitest';

import { actionsForDay } from '../actions';

describe('actionsForDay', () => {
  it('has the incoming parent pick up directly from daycare on a workday exchange', () => {
    const day = new Date(2025, 6, 15); // Tue
    const acts = actionsForDay(day, 'daycare');
    expect(acts).toHaveLength(2);
    expect(acts[0].summary).toBe('Drop off Tihu');
    expect(acts[0].location).toBe('Daycare');
    expect(acts[0].notes).toBe('Daycare care');
    expect(acts[1].time).toEqual(new Date(2025, 6, 15, 17, 30));
    expect(acts[1].summary).toBe('Pick up Tihu');
    expect(acts[1].location).toBe('Daycare');
    expect(acts[1].notes).toBe('Exchange: Father -> Mother');
    expect(acts.some((act) => act.time.getHours() === 17 && act.time.getMinutes() === 20)).toBe(
      false
    );
  });

  it('does not show mother daycare dropoff when only the pickup is an exchange', () => {
    const day = new Date(2026, 4, 12); // Tue
    const acts = actionsForDay(day, 'daycare');

    expect(acts).toHaveLength(1);
    expect(acts[0].time).toEqual(new Date(2026, 4, 12, 17, 30));
    expect(acts[0].summary).toBe('Pick up Tihu');
    expect(acts[0].location).toBe('Daycare');
    expect(acts[0].notes).toBe('Exchange: Mother -> Father');
    expect(acts.some((act) => act.notes === 'Daycare care')).toBe(false);
  });

  it('adds passive all-day note when no actions exist', () => {
    const saturday = new Date(2025, 6, 19);
    const acts = actionsForDay(saturday, 'parent');
    expect(acts).toHaveLength(1);
    expect(acts[0].actionRequired).toBe(false);
    expect(acts[0].notes).toContain('Father');
  });

  it('does not create daycare actions when care is parent', () => {
    const day = new Date(2025, 6, 16);
    const acts = actionsForDay(day, 'parent');

    expect(acts.some((act) => act.notes === 'Daycare care')).toBe(false);
    expect(acts.some((act) => act.location === 'Daycare')).toBe(false);
  });

  it('does not show daycare drop or pick actions by mother when there is no exchange', () => {
    const day = new Date(2025, 6, 16); // Wed
    const acts = actionsForDay(day, 'daycare');

    expect(acts).toHaveLength(1);
    expect(acts[0].actionRequired).toBe(false);
    expect(acts[0].notes).toContain('Mother');
    expect(acts.some((act) => act.notes === 'Daycare care')).toBe(false);
    expect(acts.some((act) => act.location === 'Daycare')).toBe(false);
  });

  it('still shows daycare drop and pick actions by father when there is no exchange', () => {
    const day = new Date(2025, 6, 14); // Mon
    const acts = actionsForDay(day, 'daycare');

    expect(acts).toHaveLength(2);
    expect(acts[0].summary).toBe('Drop off Tihu');
    expect(acts[0].location).toBe('Daycare');
    expect(acts[1].summary).toBe('Pick up Tihu');
    expect(acts[1].location).toBe('Daycare');
  });

  it('emits a passive holiday note and suppresses conflicting daycare actions', () => {
    const laborDay = new Date(2026, 8, 7);
    const acts = actionsForDay(laborDay, 'daycare');

    expect(acts.some((act) => act.notes?.includes('Labor Day Weekend'))).toBe(true);
    expect(acts.some((act) => act.notes === 'Daycare care')).toBe(false);
  });

  it('suppresses exchanges that occur during holiday windows', () => {
    const laborSunday = new Date(2026, 8, 6);
    const acts = actionsForDay(laborSunday, 'daycare');

    expect(acts).toHaveLength(1);
    expect(acts[0].actionRequired).toBe(false);
    expect(acts[0].notes).toContain('Labor Day Weekend');
  });

  it('moves an exchange to the holiday start when holiday custody changes parent', () => {
    const mothersDay = new Date(2026, 4, 10);
    const acts = actionsForDay(mothersDay, 'daycare');
    const exchanges = acts.filter((act) => act.notes?.startsWith('Exchange:'));

    expect(exchanges).toHaveLength(1);
    expect(exchanges[0].time).toEqual(new Date(2026, 4, 10, 8, 30));
    expect(exchanges[0].notes).toBe('Exchange: Father -> Mother');
  });

  it('explicitly marks a holiday that does not change the regular custody schedule', () => {
    const mothersBirthday = new Date(2025, 5, 13);
    const acts = actionsForDay(mothersBirthday, 'daycare');
    const holidayNote = acts.find((act) => act.notes?.includes("Mother's Birthday"));

    expect(holidayNote?.notes).toContain('no schedule change');
    expect(acts.some((act) => act.notes?.startsWith('Exchange:'))).toBe(false);
  });
});

