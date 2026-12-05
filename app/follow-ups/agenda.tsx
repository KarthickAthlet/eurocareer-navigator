'use client';

import { useEffect, useState } from 'react';
import { groupFollowUps } from './groups';
import { readApplications, type Application } from '../application-tracker/application-storage';

export default function FollowUpAgenda({ initialApplications }: { initialApplications: Application[] | null }) {
  const [agenda, setAgenda] = useState<{ applications: Application[]; today: string } | null>(null);
  const [error, setError] = useState(false);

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
  if (!groups.length) return <p>No open applications have a follow-up date.</p>;

  return groups.map(({ label, entries }) => (
    <section key={label} aria-label={label}>
      <h2>{label}</h2>
      <ul>
        {entries.map(({ application }) => (
          <li key={application.id}>
            <strong>{application.role}</strong> at {application.employer}{' · '}
            <time dateTime={application.followUpDate}>{application.followUpDate}</time>
            {typeof application.nextAction === 'string' && application.nextAction && <p>{application.nextAction}</p>}
          </li>
        ))}
      </ul>
    </section>
  ));
}
