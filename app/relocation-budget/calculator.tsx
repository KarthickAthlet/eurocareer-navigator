'use client';

import { useState } from 'react';

const fields = [
  { label: 'Monthly take-home pay', name: 'income' },
  { label: 'Monthly rent and utilities', name: 'housing' },
  { label: 'Other monthly expenses', name: 'expenses' },
  { label: 'One-time moving costs', name: 'moving' },
] as const;

export default function BudgetCalculator() {
  const [estimate, setEstimate] = useState<{ monthly: number; firstMonth: number; firstMonthCosts: number } | null>(null);
  const format = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <section aria-labelledby="budget-heading">
      <h2 id="budget-heading">Calculate your budget</h2>
      <form onChange={() => setEstimate(null)} onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const amount = (name: string) => Math.round(Number(data.get(name)) * 100);
        const recurring = amount('housing') + amount('expenses');
        const firstMonthCosts = recurring + amount('moving');
        setEstimate({
          monthly: amount('income') - recurring,
          firstMonth: amount('income') - firstMonthCosts,
          firstMonthCosts,
        });
      }}>
        {fields.map(({ label, name }) => (
          <p key={name}>
            <label htmlFor={name}>{label}</label>{' '}
            <input id={name} name={name} type="number" min="0" max="100000000" step="0.01" required={name !== 'moving'} />
          </p>
        ))}
        <button type="submit">Calculate budget</button>
      </form>
      <div aria-live="polite">
        {estimate && (
          <dl>
            <dt>Monthly balance</dt>
            <dd>{format.format(estimate.monthly / 100)}</dd>
            <dt>First-month expenses</dt>
            <dd>{format.format(estimate.firstMonthCosts / 100)}</dd>
            <dt>First-month balance</dt>
            <dd>{format.format(estimate.firstMonth / 100)}</dd>
          </dl>
        )}
      </div>
    </section>
  );
}
