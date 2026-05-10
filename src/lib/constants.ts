import type { Caretaker, TimeOfDay } from './types';

export const ANCHOR_MONDAY = new Date(2025, 6, 14);
export const EXCHANGE_WEEKDAYS = new Set<number>([2, 4, 0]);
export const WORKDAYS = new Set<number>([1, 2, 3, 4, 5]);

export const LIBRARY_LOC = 'Sunnyvale Public Library';
export const DAYCARE_LOC = 'Daycare';

export const DROP_TIME: TimeOfDay = { h: 8, m: 30 };
export const PICK_TIME: TimeOfDay = { h: 17, m: 30 };
export const EXCHANGE_TIME: TimeOfDay = { h: 17, m: 30 };

export const CARE_COLOR: Record<Caretaker, string> = {
  father: 'tihu-father',
  mother: 'tihu-mother',
  daycare: 'tihu-daycare'
};

