'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { readApplications, statuses, writeApplications, type Application } from './application-tracker/application-storage';
import { changeAccountApplications } from './application-tracker/actions';
import type { accountApplications } from './application-tracker/account-storage';
import { calendarDate } from '../lib/jobs/follow-up-calendar';
import { formatDay, localToday, relativeDay } from '../lib/dates/friendly';

export default function CareerDashboard({ source }: { source: Awaited<ReturnType<typeof accountApplications>> }) {
  const [browserApplications, setApplications] = useState<Application[] | null>(null);
  const [readError, setReadError] = useState(false);
  const [browserSetup, setBrowserSetup] = useState<{ profile: boolean; shortlist: boolean } | null>(null);

  useEffect(() => {
    try {
      const profile: unknown = JSON.parse(localStorage.getItem('eurocareer.candidate-profile') ?? 'null');
      const shortlist: unknown = JSON.parse(localStorage.getItem('eurocareer.city-shortlist') ?? '[]');
      setBrowserSetup({
        profile: Boolean(profile && typeof profile === 'object' &&
          Object.values(profile).some((value) => typeof value === 'string' && value.trim())),
        shortlist: Array.isArray(shortlist) && shortlist.length > 0,
      });
    } catch {
      setBrowserSetup({ profile: false, shortlist: false });
    }
  }, []);

  useEffect(() => {
    if (source.mode !== 'browser' && source.mode !== 'signed-out') return;
    try {
      setApplications(readApplications());
    } catch {
      setReadError(true);
    }
  }, [source.mode]);

  const [accountApplications, setAccountApplications] = useState<Application[] | null>(
    source.mode === 'account' ? source.applications : null);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState('');
  const applications = source.mode === 'account' ? accountApplications : browserApplications;
  const date = new Date();
  const today = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0'))
    .join('');
  const isoDay = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('-');

  // Clearing or moving a follow-up date is the only change made from the home page.
  async function changeFollowUp(application: Application, followUpDate: string) {
    if (busyId) return;
    const record = { ...application, followUpDate };
    setBusyId(application.id);
    setActionError('');
    try {
      if (source.mode === 'account') {
        const result = await changeAccountApplications({ type: 'edit', record });
        if ('error' in result) { setActionError(result.error); return; }
        setAccountApplications((current) => (current ?? []).map((item) => item.id === record.id ? record : item));
      } else {
        const next = readApplications().map((item) => item.id === record.id ? { ...item, followUpDate } : item);
        writeApplications(next);
        setApplications(next);
      }
    } catch {
      setActionError('The follow-up could not be updated. Try again from the application tracker.');
    } finally {
      setBusyId('');
    }
  }

  function snooze(application: Application) {
    const date = new Date();
    date.setDate(date.getDate() + 2);
    void changeFollowUp(application, isoDay(date));
  }

  const followUps = (applications ?? []).flatMap((application) => {
    const due = calendarDate(application.followUpDate);
    return application.status !== 'Closed' && due && due <= today
      ? [{ application, due }]
      : [];
  }).sort((a, b) => a.due.localeCompare(b.due));

  const interviews = (applications ?? []).flatMap((application) => {
    const date = calendarDate(application.interviewDate ?? undefined);
    return application.status !== 'Closed' && date && date >= today ? [{ application, date }] : [];
  }).sort((a, b) => a.date.localeCompare(b.date));

  const steps = [
    { label: 'Complete your candidate profile', href: '/profile', done: browserSetup?.profile ?? false },
    { label: 'Shortlist a destination city', href: '/countries', done: browserSetup?.shortlist ?? false },
    { label: 'Save your first application', href: '/application-tracker#add-application', done: (applications ?? []).length > 0 },
    { label: 'Set a follow-up date', href: '/application-tracker',
      done: (applications ?? []).some((application) => Boolean(application.followUpDate)) },
  ];
  const completed = steps.filter(({ done }) => done).length;
  // Until this browser's data is read, show the checklist a new visitor would see, so the page
  // keeps its layout instead of swapping a loading line for a taller panel after hydration.
  const loading = source.mode !== 'error' && !readError && (applications === null || browserSetup === null);
  const showSteps = loading || completed < steps.length;

  const daysBetween = (from: string, to: string) => Math.round(
    (Date.UTC(+to.slice(0, 4), +to.slice(4, 6) - 1, +to.slice(6)) - Date.UTC(+from.slice(0, 4), +from.slice(4, 6) - 1, +from.slice(6))) / 86400000);
  const overdue = followUps.filter(({ due }) => due < today);
  const dueToday = followUps.filter(({ due }) => due === today);
  const nextInterview = interviews.find(({ date }) => daysBetween(today, date) <= 14);
  const focus = overdue[0]
    ? { kind: 'overdue' as const, ...overdue[0] }
    : dueToday[0] ? { kind: 'today' as const, ...dueToday[0] }
      : nextInterview ? { kind: 'interview' as const, application: nextInterview.application, due: nextInterview.date } : null;
  const showFullSteps = showSteps && (loading || applications?.length === 0);

  const followUpActions = (application: Application) => (
    <span className="follow-up-actions">
      <button type="button" disabled={Boolean(busyId)} onClick={() => void changeFollowUp(application, '')}>
        Mark done<span className="visually-hidden"> for {application.role} at {application.employer}</span>
      </button>
      <button type="button" disabled={Boolean(busyId)} onClick={() => snooze(application)}>
        Snooze 2 days<span className="visually-hidden"> for {application.role} at {application.employer}</span>
      </button>
    </span>
  );

  return (
    <>
    {focus && (
      <section className="next-action" aria-labelledby="next-action" data-kind={focus.kind}>
        <h2 id="next-action">Next best action</h2>
        <p className="next-action-title">
          {focus.kind === 'interview' ? 'Prepare for your interview' : 'Follow up'} with <strong>{focus.application.employer}</strong> about {focus.application.role}
        </p>
        <p className="next-action-meta">
          {focus.kind === 'overdue' && <span className="due-tag" data-urgency="overdue">{daysBetween(focus.due, today) === 1 ? '1 day overdue' : `${daysBetween(focus.due, today)} days overdue`}</span>}
          {focus.kind === 'today' && <span className="due-tag" data-urgency="today">Due today</span>}
          {focus.kind === 'interview' && <>Interview <time dateTime={focus.application.interviewDate ?? undefined}>{relativeDay(localToday(), focus.application.interviewDate ?? '')} · {formatDay(focus.application.interviewDate ?? '')}</time></>}
          {focus.kind !== 'interview' && typeof focus.application.nextAction === 'string' && focus.application.nextAction && <> {focus.application.nextAction}</>}
        </p>
        <div className="next-action-buttons">
          {focus.kind === 'interview'
            ? <Link className="primary-link" href="/interview-prep">Open interview practice</Link>
            : <>{followUpActions(focus.application)}<Link href="/follow-ups">See all follow-ups</Link></>}
        </div>
        {actionError && <p role="alert">{actionError}</p>}
      </section>
    )}
    {showFullSteps && (
      <section className="getting-started" aria-labelledby="getting-started" aria-busy={loading || undefined}>
        <h2 id="getting-started">Get started</h2>
        <p>{loading ? 'Checking your progress…' : `${completed} of ${steps.length} done`}</p>
        <ol>
          {steps.map(({ label, href, done }) => (
            <li key={label} data-done={done}>
              {done ? <><span>{label}</span><span className="visually-hidden"> (done)</span></> : <Link href={href}>{label}</Link>}
            </li>
          ))}
        </ol>
      </section>
    )}
    {showSteps && !showFullSteps && (
      <details className="getting-started getting-started-compact">
        <summary>
          <span>Get started</span>
          <span className="setup-progress" aria-hidden="true"><span style={{ width: `${completed / steps.length * 100}%` }} /></span>
          <span>{completed} of {steps.length} done</span>
        </summary>
        <ol>
          {steps.map(({ label, href, done }) => (
            <li key={label} data-done={done}>
              {done ? <><span>{label}</span><span className="visually-hidden"> (done)</span></> : <Link href={href}>{label}</Link>}
            </li>
          ))}
        </ol>
      </details>
    )}
    {!(showSteps && (loading || applications?.length === 0)) && <section aria-labelledby="career-dashboard">
      <h2 id="career-dashboard">Your pipeline</h2>
      {source.mode === 'signed-out' && <p>Use this browser to track jobs, or <Link href="/sign-in">sign in</Link> to see your account applications.</p>}
      {source.mode === 'error' || readError ? <p role="alert">Saved applications could not be loaded.</p> :
        applications === null ? <p>Loading application activity…</p> :
        applications.length === 0 ? <p><Link href="/application-tracker#add-application">Save your first application</Link> to see your pipeline and follow-ups here.</p> :
        <>
          <ul className="pipeline-counts">
            {statuses.map((status) => (
              <li key={status}>
                <Link href={`/application-tracker?status=${status}`}>
                  <strong>{applications.filter((item) => item.status === status).length}</strong> {status}
                </Link>
              </li>
            ))}
          </ul>
          <h3>Follow-ups due</h3>
          {followUps.length === 0 ? <p>Nothing is due today or overdue.</p> : (
            <ul className="follow-up-rows">
              {followUps.slice(0, 5).map(({ application, due }) => (
                <li key={application.id}>
                  <div>
                    <strong>{application.role}</strong> at {application.employer}{' '}
                    <span className="due-tag" data-urgency={due === today ? 'today' : 'overdue'}>{due === today ? 'Due today' : 'Overdue'}</span>{' '}
                    <time dateTime={application.followUpDate}>{due === today ? formatDay(application.followUpDate ?? '') : `${relativeDay(localToday(), application.followUpDate ?? '')} · ${formatDay(application.followUpDate ?? '')}`}</time>
                    {typeof application.nextAction === 'string' && application.nextAction && <p>{application.nextAction}</p>}
                  </div>
                  {followUpActions(application)}
                </li>
              ))}
            </ul>
          )}
          {followUps.length > 5 && <p>Showing 5 of {followUps.length} due follow-ups.</p>}
          {!focus && actionError && <p role="alert">{actionError}</p>}
          <p><Link href="/follow-ups">View all follow-ups</Link></p>
          {interviews.length > 0 && (
            <>
              <h3>Upcoming interviews</h3>
              <ul>
                {interviews.slice(0, 3).map(({ application }) => (
                  <li key={application.id}>
                    <strong>{application.role}</strong> at {application.employer}
                    {' · '}<time dateTime={application.interviewDate ?? undefined}>{formatDay(application.interviewDate ?? '')}</time> ({relativeDay(localToday(), application.interviewDate ?? '')})
                  </li>
                ))}
              </ul>
            </>
          )}
        </>}
    </section>}
    </>
  );
}
