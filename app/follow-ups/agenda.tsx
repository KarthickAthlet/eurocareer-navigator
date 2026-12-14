'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { groupFollowUps } from './groups';
import { readApplications, type Application } from '../application-tracker/application-storage';

export default function FollowUpAgenda({ initialApplications, initiallyDueOnly }: { initialApplications: Application[] | null; initiallyDueOnly: boolean }) {
  const [agenda, setAgenda] = useState<{ applications: Application[]; today: string } | null>(null);
  const [error, setError] = useState(false);
  const [dueOnly, setDueOnly] = useState(initiallyDueOnly);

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
  if (!groups.length) return <p>No open applications have a follow-up date. <Link href="/application-tracker">Open your tracker to schedule one.</Link></p>;

  const visible = dueOnly ? groups.filter(({ label }) => label !== 'Upcoming') : groups;

  return (
    <>
      <p>
        <label>
          <input type="checkbox" checked={dueOnly} onChange={(event) => setDueOnly(event.target.checked)} />{' '}
          Show only overdue and due today
        </label>
      </p>
      {visible.length === 0 && <p role="status">Nothing is due today or overdue.</p>}
      {visible.map(({ label, entries }) => (
        <section className="follow-up-group" key={label} aria-label={label}>
          <h2>{label}</h2>
          <ul>
            {entries.map(({ application }) => (
              <li key={application.id}>
                <strong>{application.role}</strong> at {application.employer}{' · '}
                <time dateTime={application.followUpDate}>{application.followUpDate}</time>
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
