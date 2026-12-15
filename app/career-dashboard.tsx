'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { readApplications, statuses, type Application } from './application-tracker/application-storage';
import type { accountApplications } from './application-tracker/account-storage';
import { calendarDate } from '../lib/jobs/follow-up-calendar';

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

  return (
    <>
    {showSteps && (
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
    {!(showSteps && (loading || applications?.length === 0)) && <section aria-labelledby="career-dashboard">
      <h2 id="career-dashboard">Your next steps</h2>
      {source.mode === 'signed-out' && <p>Use this browser to track jobs, or <Link href="/sign-in">sign in</Link> to see your account applications.</p>}
      {source.mode === 'error' || readError ? <p role="alert">Saved applications could not be loaded.</p> :
        applications === null ? <p>Loading application activity…</p> :
        applications.length === 0 ? <p><Link href="/application-tracker#add-application">Save your first application</Link> to see your pipeline and follow-ups here.</p> :
        <>
          <h3>Application pipeline</h3>
          <ul className="pipeline-counts">
            {statuses.map((status) => (
              <li key={status}><strong>{applications.filter((item) => item.status === status).length}</strong> {status}</li>
            ))}
          </ul>
          <h3>Follow-ups due</h3>
          {followUps.length === 0 ? <p>No open follow-ups are due today or overdue.</p> : (
            <ul>
              {followUps.slice(0, 5).map(({ application, due }) => (
                <li key={application.id}>
                  <strong>{application.role}</strong> at {application.employer}{' '}
                  <span className="due-tag">{due === today ? 'Due today' : 'Overdue'}</span>{' '}
                  <time dateTime={application.followUpDate}>{application.followUpDate}</time>
                  {typeof application.nextAction === 'string' && application.nextAction && <p>{application.nextAction}</p>}
                </li>
              ))}
            </ul>
          )}
          {followUps.length > 5 && <p>Showing 5 of {followUps.length} due follow-ups.</p>}
          <p><Link href="/follow-ups">View all follow-ups</Link></p>
          {interviews.length > 0 && (
            <>
              <h3>Upcoming interviews</h3>
              <ul>
                {interviews.slice(0, 3).map(({ application }) => (
                  <li key={application.id}>
                    <strong>{application.role}</strong> at {application.employer}
                    {' · '}<time dateTime={application.interviewDate ?? undefined}>{application.interviewDate}</time>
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
