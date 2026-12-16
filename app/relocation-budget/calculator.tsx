'use client';

import { useState } from 'react';
import './budget-ui.css';

const fields = [
  { label: 'Monthly take-home pay', name: 'income' },
  { label: 'Monthly rent and utilities', name: 'housing' },
  { label: 'Other monthly expenses', name: 'expenses' },
  { label: 'One-time moving costs', name: 'moving' },
] as const;

type Name = typeof fields[number]['name'];

// Amounts are kept in cents so totals never pick up floating-point noise.
const cents = (value: string) => (value.trim() === '' ? null : Math.round(Number(value) * 100));

export default function BudgetCalculator() {
  const [values, setValues] = useState<Record<Name, string>>({ income: '', housing: '', expenses: '', moving: '' });
  const format = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const income = cents(values.income);
  const housing = cents(values.housing);
  const expenses = cents(values.expenses);
  const moving = cents(values.moving) ?? 0;
  const valid = [income, housing, expenses, moving].every((amount) => amount === null || (Number.isFinite(amount) && amount >= 0));
  const ready = valid && income !== null && housing !== null && expenses !== null;
  const estimate = ready ? (() => {
    const recurring = housing + expenses;
    const firstMonthCosts = recurring + moving;
    return { monthly: income - recurring, firstMonth: income - firstMonthCosts, firstMonthCosts, recurring };
  })() : null;
  const share = (part: number) => (income && income > 0 ? Math.min(100, Math.max(0, (part / income) * 100)) : 0);

  return (
    <section aria-labelledby="budget-heading">
      <h2 id="budget-heading">Calculate your budget</h2>
      <p>Results update as you type. Leave moving costs empty if you have none.</p>
      <div className="budget-layout">
        <form className="budget-form" onSubmit={(event) => event.preventDefault()}>
          {fields.map(({ label, name }) => (
            <p key={name}>
              <label htmlFor={name}>{label}</label>
              <input id={name} name={name} type="number" inputMode="decimal" min="0" max="100000000" step="0.01"
                value={values[name]} onChange={(event) => setValues((current) => ({ ...current, [name]: event.target.value }))} />
            </p>
          ))}
        </form>
        <div className="budget-result" aria-live="polite">
          {!valid ? <p>Enter amounts of zero or more.</p> : !estimate ? <p>Enter your take-home pay, rent and other monthly expenses to see your balance.</p> : <>
            <dl className="budget-figures">
              <div data-sign={estimate.monthly < 0 ? 'negative' : 'positive'}>
                <dt>Monthly balance</dt><dd>{format.format(estimate.monthly / 100)}</dd>
              </div>
              <div><dt>First-month expenses</dt><dd>{format.format(estimate.firstMonthCosts / 100)}</dd></div>
              <div data-sign={estimate.firstMonth < 0 ? 'negative' : 'positive'}>
                <dt>First-month balance</dt><dd>{format.format(estimate.firstMonth / 100)}</dd>
              </div>
            </dl>
            {income !== null && income > 0 && (
              <figure className="budget-split">
                <div className="budget-bar" aria-hidden="true">
                  <span data-part="housing" style={{ width: `${share(housing ?? 0)}%` }} />
                  <span data-part="expenses" style={{ width: `${Math.min(100 - share(housing ?? 0), share(expenses ?? 0))}%` }} />
                </div>
                <figcaption>
                  Rent and utilities take {Math.round(share(housing ?? 0))}% of take-home pay and other expenses {Math.round(share(expenses ?? 0))}%
                  {estimate.monthly >= 0 ? `, leaving ${Math.round(share(estimate.monthly))}%.` : '. Monthly costs are higher than take-home pay.'}
                </figcaption>
              </figure>
            )}
          </>}
        </div>
      </div>
    </section>
  );
}
