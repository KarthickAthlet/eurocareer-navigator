'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { groupFollowUps } from './groups';
import { readApplications, type Application } from '../application-tracker/application-storage';
import { formatDay, localToday, relativeDay } from '../../lib/dates/friendly';

export default function FollowUpAgenda({ initialApplications, initiallyDueOnly }: { initialApplications: Application[] | null; initiallyDueOnly: boolean }) {
  const [agenda, setAgenda] = useState<{ applications: Application[]; today: string } | null>(null);
  const [error, setError] = useState(false);
  // The Due today tab shows overdue and due items; the All tab adds upcoming ones.
  const dueOnly = initiallyDueOnly;

  useEffect(() => {
    try {
      const now = new Date();
      const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
        .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('');
      setAgenda({ applications: initialApplications ?? readApplications(), today });
    } catch {
      setError(true);
    }
  }, [initialApplications]);

  if (error) return <p role="alert">Follow-ups could not be read from this browser.</p>;
  if (!agenda) return <p>Loading follow-ups…</p>;

  const groups = groupFollowUps(agenda.applications, agenda.today);
  if (!groups.length) return (
    <section className="follow-up-empty" aria-labelledby="follow-up-empty">
      <h2 id="follow-up-empty">Nothing to follow up yet</h2>
      <p>Add a follow-up date to an application and it appears here, grouped by when it is due.</p>
      <Link className="follow-up-empty-action" href="/application-tracker">Open the application tracker</Link>
    </section>
  );

  const visible = dueOnly ? groups.filter(({ label }) => label !== 'Upcoming') : groups;

  return (
    <>
      {visible.length === 0 && <p role="status">Nothing is due today or overdue.</p>}
      {visible.map(({ label, entries }) => (
        <section className="follow-up-group" key={label} aria-label={label}>
          <h2>{label}</h2>
          <ul>
            {entries.map(({ application }) => (
              <li key={application.id}>
                <strong>{application.role}</strong> at {application.employer}{' · '}
                <time dateTime={application.followUpDate}>{formatDay(application.followUpDate ?? '')}</time> <span className="relative-day">({relativeDay(localToday(), application.followUpDate ?? '')})</span>
                {application.location && <p>Location: {application.location}</p>}
                {typeof application.nextAction === 'string' && application.nextAction && <p>{application.nextAction}</p>}
              </li>
        ))}
      </ul>
    </section>
      ))}
    </>
  );
}
