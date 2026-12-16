'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { groupFollowUps } from './groups';
import { readApplications, writeApplications, type Application } from '../application-tracker/application-storage';
import { changeAccountApplications } from '../application-tracker/actions';

type RecruiterEmail = { company: string; email: string; name: string };

// Recruiter contacts saved in this browser, used to offer an email link for an employer.
function recruiterEmails(): RecruiterEmail[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('eurocareer.recruiter-contacts') ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved.flatMap((item) => {
      if (typeof item !== 'object' || item === null) return [];
      const { company, email, name } = item as Record<string, unknown>;
      return typeof company === 'string' && typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ? [{ company, email, name: typeof name === 'string' ? name : '' }] : [];
    });
  } catch {
    return [];
  }
}
import { formatDay, localToday, relativeDay } from '../../lib/dates/friendly';

export default function FollowUpAgenda({ initialApplications, initiallyDueOnly }: { initialApplications: Application[] | null; initiallyDueOnly: boolean }) {
  const [agenda, setAgenda] = useState<{ applications: Application[]; today: string } | null>(null);
  const [error, setError] = useState(false);
  const [contacts, setContacts] = useState<RecruiterEmail[]>([]);
  const [busyId, setBusyId] = useState('');
  const [message, setMessage] = useState('');
  // The Due today tab shows overdue and due items; the All tab adds upcoming ones.
  const dueOnly = initiallyDueOnly;

  useEffect(() => {
    try {
      const now = new Date();
      const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
        .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('');
      setAgenda({ applications: initialApplications ?? readApplications(), today });
      setContacts(recruiterEmails());
    } catch {
      setError(true);
    }
  }, [initialApplications]);

  async function changeFollowUp(application: Application, followUpDate: string, done: string) {
    if (busyId || !agenda) return;
    const record = { ...application, followUpDate };
    setBusyId(application.id);
    setMessage('');
    try {
      if (initialApplications) {
        const result = await changeAccountApplications({ type: 'edit', record });
        if ('error' in result) { setMessage(result.error); return; }
      } else {
        writeApplications(readApplications().map((item) => item.id === record.id ? { ...item, followUpDate } : item));
      }
      setAgenda({ ...agenda, applications: agenda.applications.map((item) => item.id === record.id ? record : item) });
      setMessage(done);
    } catch {
      setMessage('The follow-up could not be updated. Try again from the application tracker.');
    } finally {
      setBusyId('');
    }
  }

  function inTwoDays() {
    const date = new Date();
    date.setDate(date.getDate() + 2);
    return localToday(date);
  }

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
      <p role="status" className="follow-up-message">{message}</p>
      {visible.length === 0 && <p>Nothing is due today or overdue.</p>}
      {visible.map(({ label, entries }) => (
        <section className="follow-up-group" key={label} aria-label={label}>
          <h2>{label}</h2>
          <ul>
            {entries.map(({ application }) => {
              const contact = contacts.find(({ company }) => company.trim().toLowerCase() === application.employer.trim().toLowerCase());
              const subject = `Following up on my ${application.role} application`;
              return (
              <li key={application.id} className="follow-up-task">
                <div>
                  <strong>{application.role}</strong> at {application.employer}{' · '}
                  <time dateTime={application.followUpDate}>{formatDay(application.followUpDate ?? '')}</time> <span className="relative-day">({relativeDay(localToday(), application.followUpDate ?? '')})</span>
                  {application.location && <p>Location: {application.location}</p>}
                  {typeof application.nextAction === 'string' && application.nextAction && <p>Next action: {application.nextAction}</p>}
                </div>
                <div className="follow-up-actions">
                  <button type="button" disabled={Boolean(busyId)} onClick={() => void changeFollowUp(application, '', `Marked done: ${application.role} at ${application.employer}.`)}>
                    Mark done<span className="visually-hidden"> for {application.role} at {application.employer}</span>
                  </button>
                  <button type="button" disabled={Boolean(busyId)} onClick={() => void changeFollowUp(application, inTwoDays(), `Snoozed until ${formatDay(inTwoDays())}: ${application.role} at ${application.employer}.`)}>
                    Snooze 2 days<span className="visually-hidden"> for {application.role} at {application.employer}</span>
                  </button>
                  {contact
                    ? <a href={`mailto:${contact.email}?subject=${encodeURIComponent(subject)}`}>Email {contact.name || 'the recruiter'}<span className="visually-hidden"> at {application.employer}</span></a>
                    : <Link href="/recruiters">Add a recruiter contact<span className="visually-hidden"> for {application.employer}</span></Link>}
                </div>
              </li>
              );
            })}
      </ul>
    </section>
      ))}
    </>
  );
}
