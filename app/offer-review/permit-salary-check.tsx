'use client';

import { useState } from 'react';
import { comparePermitSalary, salaryCriteria, verifiedThrough } from './permit-salary';

export default function PermitSalaryCheck() {
  const [selected, setSelected] = useState<string>(salaryCriteria[0].id);
  const [salary, setSalary] = useState('');
  const [date, setDate] = useState('');
  const criterion = salaryCriteria.find(({ id }) => id === selected) ?? salaryCriteria[0];
  const result = salary && date ? comparePermitSalary(criterion, date, Number(salary)) : null;
  const threshold = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(criterion.amount);

  return (
    <section aria-labelledby="permit-salary">
      <h2 id="permit-salary">Check a permit salary threshold</h2>
      <p>Choose the criterion that applies to your offer. This compares salary only. Check the official rules for which pay counts and any occupation, qualification, and employer requirements.</p>
      <p><label htmlFor="permit-category">Permit and salary criterion</label>{' '}
        <select id="permit-category" value={selected} onChange={(event) => { setSelected(event.target.value); setSalary(''); }}>
          {salaryCriteria.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>
      </p>
      <p><label htmlFor="permit-application-date">Applicable date</label>{' '}
        <input id="permit-application-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        {' '}Use the date specified by the authority for your situation.
      </p>
      <p><label htmlFor="permit-gross-pay">Qualifying gross pay per {criterion.period} (EUR)</label>{' '}
        <input id="permit-gross-pay" type="number" min="0" step="0.01" value={salary} onChange={(event) => setSalary(event.target.value)} />
      </p>
      <p>Recorded threshold: {threshold} per {criterion.period}, checked for dates from {criterion.from} through {verifiedThrough}. <a href={criterion.source}>Official salary and eligibility criteria</a></p>
      <p role="status">
        {result === 'meets-amount' && 'The entered amount meets the selected salary threshold.'}
        {result === 'below-amount' && 'The entered amount is below the selected salary threshold.'}
        {result === 'outside-period' && 'No verified amount is recorded for this date. Check the official source.'}
        {result === 'invalid-salary' && 'Enter a valid gross salary in euros.'}
      </p>
    </section>
  );
}
