import './styles/fullcalendar.css';
import './styles/index.css';

import { renderAgenda } from './views/agenda';
import { buildIcs, renderIcsCalendar } from './views/ics';
import { bindTimelineHover, renderTimeline } from './views/timeline';
import { renderTodoManager } from './views/todoManager';
import { renderTodoTree } from './views/todoTree';
import type { CareMode } from './lib/types';

type Format = 'timeline' | 'agenda' | 'todo-mgr' | 'todo-tree' | 'ics';

const parseISODate = (value: string) => {
  const [yy, mm, dd] = value.split('-').map(Number);
  return new Date(yy, mm - 1, dd);
};

const formatLocalDateInput = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(
    2,
    '0'
  )}`;

const MONTHS = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december'
];

const parseMonth = (raw: string) => {
  const s = raw.toLowerCase();
  if (/^\d{1,2}$/.test(s)) {
    const n = Number(s);
    return n >= 1 && n <= 12 ? n : null;
  }
  const idx = MONTHS.findIndex((m) => m === s || m.slice(0, 3) === s || (s === 'sept' && m === 'september'));
  return idx >= 0 ? idx + 1 : null;
};

const parseMonthHash = (hash: string, now: Date) => {
  const cleaned = hash.replace(/^#/, '').trim().replace(/^\/+|\/+$/g, '');
  if (!cleaned) return null;
  const parts = cleaned.split('/');
  if (parts.length > 2) return null;
  const month = parseMonth(parts[parts.length - 1]);
  if (!month) return null;
  const diff = month - (now.getMonth() + 1);
  const year =
    parts.length === 2
      ? /^\d{4}$/.test(parts[0])
        ? Number(parts[0])
        : null
      : now.getFullYear() + (diff < -6 ? 1 : diff > 6 ? -1 : 0);
  if (!year || year < 1000) return null;
  return { start: new Date(year, month - 1, 1), days: new Date(year, month, 0).getDate() };
};

const isButton = (el: EventTarget | null): el is HTMLButtonElement =>
  !!el && el instanceof HTMLButtonElement;

export function setupApp(doc: Document = document) {
  const tabsEl = doc.getElementById('tabs');
  const careGroup = doc.getElementById('careGroup');
  const outputEl = doc.getElementById('output');
  const linkEl = doc.getElementById('downloadLink') as HTMLAnchorElement | null;
  const form = doc.getElementById('form') as HTMLFormElement | null;
  const startInput = doc.getElementById('start') as HTMLInputElement | null;
  const daysInput = doc.getElementById('days') as HTMLInputElement | null;

  if (!tabsEl || !careGroup || !outputEl || !linkEl || !form || !startInput || !daysInput) {
    throw new Error('Missing core DOM nodes');
  }

  let currentFmt: Format = 'timeline';
  let currentCareMode: CareMode = 'daycare';
  let prevUrl: string | null = null;

  const resetDownloadLink = () => {
    if (prevUrl) {
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(prevUrl);
      }
      prevUrl = null;
    }
    linkEl.classList.add('hidden');
    linkEl.removeAttribute('href');
  };

  const enableDownloadLink = (icsText: string) => {
    resetDownloadLink();
    const blob = new Blob([icsText], { type: 'text/calendar' });
    prevUrl = typeof URL.createObjectURL === 'function' ? URL.createObjectURL(blob) : null;
    if (!prevUrl) return;
    linkEl.href = prevUrl;
    linkEl.download = 'tihu.ics';
    linkEl.textContent = 'Download tihu.ics';
    linkEl.classList.remove('hidden');
  };

  const renderPre = (text: string) => {
    outputEl.innerHTML = `<pre class="todo">${text}</pre>`;
  };

  const generate = () => {
    const startStr = startInput.value;
    if (!startStr) {
      outputEl.textContent = 'Pick a start date.';
      resetDownloadLink();
      return;
    }
    const startDate = parseISODate(startStr);
    const span = Number.parseInt(daysInput.value, 10) || 14;

    if (currentFmt === 'agenda') {
      outputEl.innerHTML = renderAgenda(startDate, span, currentCareMode);
      resetDownloadLink();
    } else if (currentFmt === 'todo-mgr') {
      renderPre(renderTodoManager(startDate, span, currentCareMode));
      resetDownloadLink();
    } else if (currentFmt === 'todo-tree') {
      outputEl.innerHTML = renderTodoTree(startDate, span, currentCareMode);
      resetDownloadLink();
    } else if (currentFmt === 'timeline') {
      outputEl.innerHTML = renderTimeline(startDate, span, currentCareMode);
      bindTimelineHover(outputEl);
      resetDownloadLink();
    } else {
      const icsText = buildIcs(startDate, span, currentCareMode);
      renderIcsCalendar(outputEl, icsText);
      enableDownloadLink(icsText);
    }
  };

  tabsEl.addEventListener('click', (event) => {
    if (!isButton(event.target)) return;
    currentFmt = event.target.dataset.fmt as Format;
    Array.from(tabsEl.children).forEach((child) =>
      child.classList.toggle('active', child === event.target)
    );
    generate();
  });

  careGroup.addEventListener('click', (event) => {
    if (!isButton(event.target)) return;
    currentCareMode = event.target.dataset.care as CareMode;
    Array.from(careGroup.children).forEach((child) =>
      child.classList.toggle('active', child === event.target)
    );
    generate();
  });

  form.addEventListener('input', generate);
  form.addEventListener('change', generate);

  const now = new Date();
  const route = parseMonthHash(doc.defaultView?.location.hash ?? '', now);
  if (route) {
    startInput.value = formatLocalDateInput(route.start);
    daysInput.value = String(route.days);
  } else {
    startInput.value = formatLocalDateInput(now);
  }
  generate();

  return { generate };
}

document.addEventListener('DOMContentLoaded', () => {
  setupApp();
});

