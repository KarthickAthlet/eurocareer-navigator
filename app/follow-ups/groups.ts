import { calendarDate } from '../../lib/jobs/follow-up-calendar.ts';
import type { Application } from '../application-tracker/application-storage';

export function groupFollowUps(applications: Application[], today: string) {
  const dated = applications.flatMap((application) => {
    const date = calendarDate(application.followUpDate);
    return application.status !== 'Closed' && date ? [{ application, date }] : [];
  }).sort((a, b) => a.date.localeCompare(b.date));

  return [
    { label: 'Overdue', entries: dated.filter(({ date }) => date < today) },
    { label: 'Today', entries: dated.filter(({ date }) => date === today) },
    { label: 'Upcoming', entries: dated.filter(({ date }) => date > today) },
  ].filter(({ entries }) => entries.length > 0);
}
