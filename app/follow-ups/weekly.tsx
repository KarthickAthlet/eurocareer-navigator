'use client';

import { useEffect, useState } from 'react';
import { calendarDate } from '../../lib/jobs/follow-up-calendar';
import { readApplications, type Application } from '../application-tracker/application-storage';

import { medianReplyDays, searchStats } from './search-stats';

function StatsTable({ caption, groups }: { caption: string; groups: ReturnType<typeof searchStats>['totals'] }) {
  if (!groups.size) return null;
  return (
    <div className="stats-table-wrap">
      <table className="stats-table" role="table">
        <caption>{caption}</caption>
        <thead role="rowgroup"><tr role="row">{['Group', 'Applied', 'Reached interview', 'Reached offer', 'Median reply time'].map((heading) => <th scope="col" role="columnheader" key={heading}>{heading}</th>)}</tr></thead>
        <tbody role="rowgroup">{[...groups].sort(([a], [b]) => a.localeCompare(b)).map(([label, stats]) => {
          const rate = (count: number) => `${count} (${Math.round(count / stats.applied * 100)}%)`;
          const median = medianReplyDays(stats.replyDays);
          return <tr role="row" key={label}>
            <th scope="row" role="rowheader">{label}</th><td role="cell" data-label="Applied">{stats.applied}</td><td role="cell" data-label="Reached interview">{rate(stats.interviewing)}</td>
            <td role="cell" data-label="Reached offer">{rate(stats.offers)}</td><td role="cell" data-label="Median reply time">{median === null ? 'No timed replies' : `${median.toFixed(1)} days (${stats.replyDays.length})`}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  );
}

function dateKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('');
}

export default function WeeklyReview({ initialApplications }: { initialApplications: Application[] | null }) {
  const [summary, setSummary] = useState<{ rows: [string, number][]; stats: ReturnType<typeof searchStats> } | { error: true } | null>(null);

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
      setSummary({ stats: searchStats(applications), rows: [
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
  const { totals, bySource, byLocation, byCountry } = summary.stats;
  return (
    <>
      <dl className="weekly-stats">{summary.rows.map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}</dl>
      <section aria-labelledby="search-stats-title">
        <h2 id="search-stats-title">Application outcomes across all time</h2>
        <p>Counts use recorded stages. Reply time uses the first logged reply after the first logged application. Source groups use listing domains and location groups use the tracker’s saved location text.</p>
        {totals.size ? <>
          <StatsTable caption="All applications" groups={totals} />
          <StatsTable caption="By listing domain" groups={bySource} />
          <StatsTable caption="By country (Germany, Netherlands, Ireland)" groups={byCountry} />
          <StatsTable caption="By saved location" groups={byLocation} />
        </> : <p>Mark an application as applied to start seeing outcomes.</p>}
      </section>
    </>
  );
}
