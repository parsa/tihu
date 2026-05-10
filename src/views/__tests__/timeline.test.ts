import { describe, expect, it } from 'vitest';

import { renderTimeline } from '../timeline';

describe('renderTimeline', () => {
  it('renders proportional segments for partial-hour custody changes', () => {
    const html = renderTimeline(new Date(2025, 6, 15), 1, 'daycare');

    expect(html).toContain('class="timeline-bar"');
    expect(html).toContain('aria-label="Father 00:00-08:30"');
    expect(html).toContain('style="flex-basis:35.4167%"');
    expect(html).toContain('aria-label="Daycare 08:30-17:30"');
    expect(html).toContain('style="flex-basis:37.5000%"');
    expect(html).toContain('aria-label="Mother 17:30-24:00"');
    expect(html).toContain('style="flex-basis:27.0833%"');
  });
});
