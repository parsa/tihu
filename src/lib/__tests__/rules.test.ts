import { describe, expect, it } from 'vitest';

import { caregiverAt, custodyParent, isExchangeDay, weekParity } from '../rules';

describe('rules', () => {
  it('computes week parity based on anchor Monday', () => {
    const monday = new Date(2025, 6, 14);
    expect(weekParity(monday)).toBe(0);
    const nextMonday = new Date(2025, 6, 21);
    expect(weekParity(nextMonday)).toBe(1);
  });

  it('determines custody parent per weekday', () => {
    const wedFatherWeek = new Date(2025, 6, 16);
    expect(custodyParent(wedFatherWeek)).toBe('mother');
    const wedMotherWeek = new Date(2025, 6, 23);
    expect(custodyParent(wedMotherWeek)).toBe('father');
  });

  it('flags exchange days (Tue/Thu/Sun)', () => {
    expect(isExchangeDay(new Date(2025, 6, 15))).toBe(true);
    expect(isExchangeDay(new Date(2025, 6, 16))).toBe(false);
  });

  it('uses holiday custody instead of the weekly schedule or daycare during the window', () => {
    const independenceDay = new Date(2025, 6, 4, 12);

    expect(caregiverAt(independenceDay, 'daycare')).toBe('mother');
  });

  it('falls back to regular custody before and after holiday windows', () => {
    expect(caregiverAt(new Date(2025, 6, 4, 8, 29), 'daycare')).toBe('father');
    expect(caregiverAt(new Date(2025, 6, 4, 17, 30), 'daycare')).toBe('father');
  });

  it('uses daycare during workday daycare hours even when mother has custody', () => {
    const motherCustodyWorkday = new Date(2025, 6, 16);

    expect(custodyParent(motherCustodyWorkday)).toBe('mother');
    expect(caregiverAt(new Date(2025, 6, 16, 8, 29), 'daycare')).toBe('mother');
    expect(caregiverAt(new Date(2025, 6, 16, 12), 'daycare')).toBe('daycare');
    expect(caregiverAt(new Date(2025, 6, 16, 17, 30), 'daycare')).toBe('mother');
  });

  it('keeps Tihu at daycare until the exchange time on workday exchange days', () => {
    expect(caregiverAt(new Date(2025, 6, 15, 17, 20), 'daycare')).toBe('daycare');
    expect(caregiverAt(new Date(2025, 6, 15, 17, 30), 'daycare')).toBe('mother');
  });

  it('keeps Tihu with the custodial parent during workday hours when care is parent', () => {
    const motherCustodyWorkday = new Date(2025, 6, 16, 12);
    const fatherCustodyWorkday = new Date(2025, 6, 23, 12);

    expect(caregiverAt(motherCustodyWorkday, 'parent')).toBe('mother');
    expect(caregiverAt(fatherCustodyWorkday, 'parent')).toBe('father');
  });
});

