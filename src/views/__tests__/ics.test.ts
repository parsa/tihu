import { describe, expect, it } from 'vitest';

import { buildIcs } from '../ics';

describe('buildIcs', () => {
  it('produces valid VCALENDAR text', () => {
    const start = new Date(2025, 6, 14);
    const text = buildIcs(start, 1, 'daycare');
    expect(text).toContain('BEGIN:VCALENDAR');
    expect(text).toContain('END:VCALENDAR');
    expect(text).toContain('BEGIN:VEVENT');
  });
});

