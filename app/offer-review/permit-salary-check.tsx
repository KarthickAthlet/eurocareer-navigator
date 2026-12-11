'use client';

import { useState } from 'react';
import { comparePermitSalary, recordedOn, salaryCriteria } from './permit-salary';

const euros = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });

export default function PermitSalaryCheck() {
  const [selected, setSelected] = useState<string>(salaryCriteria[0].id);
  const [salary, setSalary] = useState('');
  const [date, setDate] = useState('');
  const criterion = salaryCriteria.find(({ id }) => id === selected) ?? salaryCriteria[0];
  const comparison = salary && date ? comparePermitSalary(criterion, date, Number(salary)) : null;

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
      <p>Recorded amounts (checked {recordedOn}):</p>
      <ul>
        {criterion.periods.map(({ from, through, amount, status }) => (
          <li key={from}>{euros.format(amount)} per {criterion.period} from {from}{through ? ` through ${through}` : ' until changed'}
            {status === 'announced' ? ' · announced, confirm the official publication' : ' · official'}</li>
        ))}
      </ul>
      <p><a href={criterion.source}>Official salary and eligibility criteria</a></p>
      <div role="status">
        {comparison?.result === 'outside-period' && <p>No amount is recorded for this date. Check the official source.</p>}
        {comparison?.result === 'invalid-salary' && <p>Enter a valid gross salary in euros.</p>}
        {comparison && 'period' in comparison && <>
          <p>{comparison.result === 'meets-amount'
            ? `The entered amount meets the ${euros.format(comparison.period.amount)} threshold.`
            : `The entered amount is below the ${euros.format(comparison.period.amount)} threshold.`}</p>
          {comparison.period.status === 'announced' && <p>This amount was announced in advance. Confirm it with the official source before relying on it.</p>}
          {comparison.latestRecorded && <p>No amount is recorded yet for {date}. This compares with the latest recorded amount, which may have changed. Check the official source.</p>}
        </>}
      </div>
    </section>
  );
}
