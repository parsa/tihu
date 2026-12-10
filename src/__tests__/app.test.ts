import { afterEach, describe, expect, it, vi } from 'vitest';

import { setupApp } from '../main';

const renderDom = () => {
  document.body.innerHTML = `
    <h1>Tihu Exchange Schedule Generator</h1>
    <form id="form" autocomplete="off">
      <label>Start date:<input type="date" id="start" required /></label>
      <label>Days horizon:<input type="number" id="days" value="5" min="1" max="365" /></label>
      <label>
        Care:
        <span id="careGroup" class="caretaker">
          <button type="button" data-care="daycare" class="active">Daycare</button>
          <button type="button" data-care="parent">Parent</button>
        </span>
      </label>
    </form>
    <div id="tabs" class="tabs">
      <button data-fmt="timeline" class="active">Timeline</button>
      <button data-fmt="agenda">Agenda</button>
      <button data-fmt="todo-mgr">Todo Manager</button>
      <button data-fmt="todo-tree">Todo Tree</button>
      <button data-fmt="ics">Calendar (ICS)</button>
    </div>
    <div id="output"></div>
    <a id="downloadLink" class="hidden">Download</a>
  `;
};

describe('setupApp', () => {
  afterEach(() => {
    window.location.hash = '';
    vi.useRealTimers();
  });

  it('renders only parent/daycare work-day care choices in the template', async () => {
    const template = await import('../templates/form.njk?raw');

    expect(template.default).toContain('Care on work-days:');
    expect(template.default).toContain('data-care="daycare"');
    expect(template.default).toContain('data-care="parent"');
    expect(template.default).not.toContain('data-care="father"');
    expect(template.default).not.toContain('data-care="mother"');
  });

  it('renders timeline by default and switches tabs', () => {
    renderDom();
    setupApp(document);
    const output = document.getElementById('output')!;
    expect(output.innerHTML).toContain('timeline');
    const agendaTab = document.querySelector('[data-fmt="agenda"]') as HTMLButtonElement;
    agendaTab.click();
    expect(output.innerHTML).toContain('agenda');
  });

  it('shows a timeline hover guide with the time under the cursor', () => {
    renderDom();
    setupApp(document);
    const bar = document.querySelector('.timeline-bar') as HTMLElement;
    const timeline = document.querySelector('.timeline') as HTMLElement;
    Object.defineProperty(bar, 'getBoundingClientRect', {
      value: () => ({ left: 100, width: 240, top: 0, bottom: 20, right: 340, height: 20 })
    });

    bar.dispatchEvent(new PointerEvent('pointermove', { clientX: 160, bubbles: true }));

    expect(timeline.style.getPropertyValue('--hover-x')).toBe('25.00%');
    expect(timeline.classList.contains('hovering')).toBe(true);
    expect(timeline.querySelector('.timeline-hover-time')?.textContent).toBe('06:00');
    expect(document.querySelectorAll('.timeline-hover-guide').length).toBeGreaterThan(1);

    timeline.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
    expect(timeline.classList.contains('hovering')).toBe(false);
  });

  it.each([
    [new Date(2026, 4, 10), '#10', '2026-10-01', '31'],
    [new Date(2026, 11, 9), '#dec', '2026-12-01', '31'],
    [new Date(2026, 11, 9), '#jan', '2027-01-01', '31'],
    [new Date(2027, 0, 9), '#dec', '2026-12-01', '31'],
    [new Date(2026, 4, 10), '#2028/02/', '2028-02-01', '29'],
    [new Date(2026, 4, 10), '#2027/apr/', '2027-04-01', '30'],
    [new Date(2026, 4, 10), '#invalid', '2026-05-10', '5']
  ])('prefills form on load for %s with hash %s', (now, hash, expectedStart, expectedDays) => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    window.location.hash = hash;
    renderDom();
    setupApp(document);

    expect((document.getElementById('start') as HTMLInputElement).value).toBe(expectedStart);
    expect((document.getElementById('days') as HTMLInputElement).value).toBe(expectedDays);
  });
});

