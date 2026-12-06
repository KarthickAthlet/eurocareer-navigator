import { createHash } from 'node:crypto';
import { calendarDate } from './follow-up-calendar.ts';

export function interviewCalendarEvent(input: unknown) {
  if (!input || typeof input !== 'object') return null;
  const { id, role, employer, date } = input as Record<string, unknown>;
  if (typeof id !== 'string' || !id || id.length > 120 ||
      typeof role !== 'string' || !role.trim() || role.length > 120 ||
      typeof employer !== 'string' || !employer.trim() || employer.length > 120 ||
      typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !calendarDate(date) || date >= '9999-12-31') return null;

  const tomorrow = new Date(`${date}T00:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return {
    id: createHash('sha256').update(JSON.stringify(['eurocareer-interview', id, date])).digest('hex'),
    summary: `Interview: ${role.trim()} at ${employer.trim()}`,
    start: { date },
    end: { date: tomorrow.toISOString().slice(0, 10) },
  };
}
