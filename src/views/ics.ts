import { Calendar } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import ICAL from 'ical.js';

import { actionsForDay } from '../lib/actions';
import { formatDateICS } from '../lib/formatters';
import type { CareMode } from '../lib/types';

export const buildIcs = (start: Date, span: number, careMode: CareMode) => {
  const tzid = 'America/Los_Angeles';
  const now = `${formatDateICS(new Date())}Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tihu Schedule//EN'];

  for (let i = 0; i < span; i += 1) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    for (const action of actionsForDay(day, careMode)) {
      const dtstart = formatDateICS(action.time);
      const uid = (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)) + '@tihu';
      const summary = action.summary === '-' && action.notes ? action.notes : action.summary;

      const extras: string[] = [];
      if (!action.actionRequired) extras.push('TRANSP:TRANSPARENT');
      if (action.location) extras.push(`LOCATION:${action.location}`);
      if (action.notes) extras.push(`DESCRIPTION:${action.notes.replace(/\n/g, '\\n')}`);

      lines.push(
        'BEGIN:VEVENT',
        `DTSTAMP:${now}`,
        `UID:${uid}`,
        `DTSTART;TZID=${tzid}:${dtstart}`,
        'DURATION:PT15M',
        `SUMMARY:${summary}`,
        ...extras,
        'END:VEVENT'
      );
    }
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
};

export const renderIcsCalendar = (mount: HTMLElement, icsText: string) => {
  mount.innerHTML = '<div id="cal"></div>';
  const target = mount.firstElementChild as HTMLElement;

  const jcal = ICAL.parse(icsText);
  const comp = new ICAL.Component(jcal);
  const events = comp.getAllSubcomponents('vevent').map((vevent) => {
    const event = new ICAL.Event(vevent);
    const desc = vevent.getFirstPropertyValue('description') ?? '';
    const loc = vevent.getFirstPropertyValue('location') ?? '';
    const title = event.summary === '-' && desc ? desc : event.summary;
    return {
      title,
      start: event.startDate.toJSDate(),
      end: event.endDate ? event.endDate.toJSDate() : undefined,
      allDay: false,
      extendedProps: { notes: desc, location: loc },
      location: loc
    };
  });

  const calendar = new Calendar(target, {
    plugins: [dayGridPlugin],
    initialView: 'dayGridMonth',
    height: 'auto',
    events
  });
  calendar.render();
};

