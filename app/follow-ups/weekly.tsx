'use client';

import { useEffect, useState } from 'react';
import { calendarDate } from '../../lib/jobs/follow-up-calendar';
import { readApplications, type Application } from '../application-tracker/application-storage';

function dateKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('');
}

export default function WeeklyReview({ initialApplications }: { initialApplications: Application[] | null }) {
  const [summary, setSummary] = useState<{ rows: [string, number][] } | { error: true } | null>(null);

  useEffect(() => {
    try {
      const applications = initialApplications ?? readApplications();
      const today = new Date();
      const start = new Date(today);
      start.setDate(start.getDate() - 6);
      const end = new Date(today);
      end.setDate(end.getDate() + 6);
      const firstDay = dateKey(start);
      const todayKey = dateKey(today);
      const lastDay = dateKey(end);
      const recent = applications.flatMap(({ activity }) => (activity ?? []).filter(({ at }) => {
        const key = dateKey(new Date(at));
        return key >= firstDay && key <= todayKey;
      }));
      const active = applications.filter(({ status }) => status !== 'Closed');
      setSummary({ rows: [
        ['Marked applied in the last 7 days', recent.filter((event) => event.kind === 'status' && event.status === 'Applied').length],
        ['Replies recorded in the last 7 days', recent.filter((event) => event.kind === 'reply').length],
        ['Interviews today or in the next 6 days', active.filter(({ interviewDate }) => {
          const date = calendarDate(interviewDate ?? undefined);
          return date !== null && date >= todayKey && date <= lastDay;
        }).length],
        ['Follow-ups due today or overdue', active.filter(({ followUpDate }) => {
          const date = calendarDate(followUpDate);
          return date !== null && date <= todayKey;
        }).length],
      ] });
    } catch {
      setSummary({ error: true });
    }
  }, [initialApplications]);

  if (!summary) return <p role="status">Loading weekly review…</p>;
  if ('error' in summary) return <p role="alert">The weekly review could not be loaded.</p>;
  return <dl>{summary.rows.map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}</dl>;
}
