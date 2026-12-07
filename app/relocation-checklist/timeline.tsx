'use client';

import { useEffect, useState } from 'react';

const storageKey = 'eurocareer.relocation-timeline';
const destinations = {
  Germany: {
    label: 'Check your address registration (Anmeldung)',
    url: 'https://www.make-it-in-germany.com/en/arriving-living/getting-started/housing-registration',
  },
  Netherlands: {
    label: 'Check municipal registration and how to obtain your BSN',
    url: 'https://www.government.nl/themes/government-and-democracy/personal-data/question-and-answer/when-should-i-register-with-the-personal-records-database-as-a-resident',
  },
  Ireland: {
    label: 'Check how to apply for a PPS Number',
    url: 'https://www.gov.ie/en/department-of-social-protection/services/get-a-personal-public-service-pps-number/',
  },
};
type Destination = keyof typeof destinations;
type Plan = { start: string; country: Destination };
const empty: Plan = { start: '', country: 'Germany' };

function shiftedDate(value: string, days: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}
const format = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

export default function RelocationTimeline() {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Partial<Plan> | null;
      const country = stored?.country && Object.hasOwn(destinations, stored.country) ? stored.country : empty.country;
      const start = typeof stored?.start === 'string' && shiftedDate(stored.start, 0) ? stored.start : '';
      setPlan({ country, start });
    } catch {
      setPlan(empty);
      setError(true);
    }
  }, []);

  function save(next: Plan) {
    setPlan(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setError(false);
    } catch {
      setError(true);
    }
  }

  const destination = plan && destinations[plan.country];
  const reminders = [
    { label: 'Check visa or work permit requirements and available appointments', days: -90 },
    { label: 'Confirm travel and temporary accommodation', days: -30 },
    { label: destination?.label ?? '', days: -14, url: destination?.url },
    { label: 'Confirm first-day logistics with your employer', days: -7 },
    { label: 'Start your new role', days: 0 },
  ];

  return (
    <section aria-labelledby="start-plan">
      <h2 id="start-plan">Plan around your job start date</h2>
      <p>These suggested reminders use your job start date. Check official guidance for deadlines tied to your arrival or visa. Your plan is saved in this browser.</p>
      <p><label htmlFor="relocation-country">Destination</label>{' '}
        <select id="relocation-country" value={plan?.country ?? empty.country} disabled={!plan}
          onChange={(event) => {
            if (plan && Object.hasOwn(destinations, event.target.value)) save({ ...plan, country: event.target.value as Destination });
          }}>
          {Object.keys(destinations).map((country) => <option key={country}>{country}</option>)}
        </select></p>
      <p><label htmlFor="relocation-start">Job start date</label>{' '}
        <input id="relocation-start" type="date" value={plan?.start ?? ''} disabled={!plan}
          onChange={(event) => { if (plan) save({ ...plan, start: event.target.value }); }} /></p>
      {error && <p role="alert">Your timeline could not be loaded or saved in this browser.</p>}
      {plan?.start && <ol>{reminders.map(({ days, label, url }) => {
        const date = shiftedDate(plan.start, days);
        return date && <li key={days}>{format.format(date)} — {url ? <a href={url}>{label}</a> : label}</li>;
      })}</ol>}
    </section>
  );
}
