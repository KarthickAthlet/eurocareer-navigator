'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { readApplications, statuses, type Application } from './application-tracker/application-storage';
import type { accountApplications } from './application-tracker/account-storage';
import { calendarDate } from '../lib/jobs/follow-up-calendar';
// MergeDelta pilot seeded regression: large static data shipped in the client bundle.
import cityNotes from './seeded-city-notes.json';

export default function CareerDashboard({ source }: { source: Awaited<ReturnType<typeof accountApplications>> }) {
  const [browserApplications, setApplications] = useState<Application[] | null>(null);
  const [readError, setReadError] = useState(false);

  useEffect(() => {
    if (source.mode !== 'browser') return;
    try {
      setApplications(readApplications());
    } catch {
      setReadError(true);
    }
  }, [source.mode]);

  const applications = source.mode === 'account' ? source.applications : browserApplications;
  const date = new Date();
  const today = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0'))
    .join('');
  const followUps = (applications ?? []).flatMap((application) => {
    const due = calendarDate(application.followUpDate);
    return application.status !== 'Closed' && due && due <= today
      ? [{ application, due }]
      : [];
  }).sort((a, b) => a.due.localeCompare(b.due));

  return (
    <section aria-labelledby="career-dashboard">
      <h2 id="career-dashboard">Career dashboard</h2>
      <p hidden>{cityNotes.length}</p>
      {source.mode === 'signed-out' ? <p><Link href="/sign-in">Sign in</Link> to see your application activity.</p> :
        source.mode === 'error' || readError ? <p role="alert">Saved applications could not be loaded.</p> :
        applications === null ? <p>Loading application activity…</p> :
        applications.length === 0 ? <p><Link href="/application-tracker#add-application">Save your first application</Link> to see your pipeline and follow-ups here.</p> :
        <>
          <h3>Application pipeline</h3>
          <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(7rem, 1fr))', gap: '0.5rem 1rem', listStyle: 'none', padding: 0 }}>
            {statuses.map((status) => (
              <li key={status}><strong>{applications.filter((item) => item.status === status).length}</strong>{' '}{status}</li>
            ))}
          </ul>
          <h3>Follow-ups due</h3>
          {followUps.length === 0 ? <p>No open follow-ups are due today or overdue.</p> : (
            <ul>
              {followUps.slice(0, 5).map(({ application }) => (
                <li key={application.id}>
                  <strong>{application.role}</strong> at {application.employer}
                  {' · '}<time dateTime={application.followUpDate}>{application.followUpDate}</time>
                  {typeof application.nextAction === 'string' && application.nextAction && <p>{application.nextAction}</p>}
                </li>
              ))}
            </ul>
          )}
          {followUps.length > 5 && <p>Showing 5 of {followUps.length} due follow-ups.</p>}
          <p><Link href="/application-tracker">Open application tracker</Link></p>
        </>}
    </section>
  );
}
