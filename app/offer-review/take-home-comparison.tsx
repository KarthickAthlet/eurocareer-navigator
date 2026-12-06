'use client';

import { useState } from 'react';
import { monthlyBudget } from './take-home';

const guidance = {
  Germany: { label: 'Official wage tax calculator', url: 'https://www.bmf-steuerrechner.de/bl/bl2026/eingabeformbl2026.xhtml' },
  Netherlands: { label: 'Official Dutch expat scheme conditions', url: 'https://www.belastingdienst.nl/wps/wcm/connect/en/individuals/content/coming-to-work-in-the-netherlands-30-percent-facility' },
  Ireland: { label: 'Official Irish income tax calculation', url: 'https://www.revenue.ie/en/jobs-and-pensions/calculating-your-income-tax/how-income-tax-is-calculated.aspx' },
} as const;

type Country = keyof typeof guidance;
const fields = [
  ['gross', 'Gross monthly pay'],
  ['incomeTax', 'Income tax and other payroll taxes'],
  ['socialInsurance', 'Employee social insurance'],
  ['otherDeductions', 'Other payroll deductions'],
  ['costs', 'Monthly city costs including rent'],
] as const;
const format = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });

function OfferBudget({ label }: { label: string }) {
  const [country, setCountry] = useState<Country>('Germany');
  const [city, setCity] = useState('');
  const [amounts, setAmounts] = useState({ gross: '', incomeTax: '', socialInsurance: '', otherDeductions: '', costs: '' });
  const complete = Object.values(amounts).every((value) => value !== '');
  const result = complete ? monthlyBudget({
    gross: Number(amounts.gross),
    incomeTax: Number(amounts.incomeTax),
    socialInsurance: Number(amounts.socialInsurance),
    otherDeductions: Number(amounts.otherDeductions),
    costs: Number(amounts.costs),
  }) : null;
  return (
    <fieldset>
      <legend>{label}</legend>
      <p><label>Country{' '}
        <select value={country} onChange={(event) => { setCountry(event.target.value as Country); setCity(''); setAmounts({ gross: '', incomeTax: '', socialInsurance: '', otherDeductions: '', costs: '' }); }}>
          {Object.keys(guidance).map((name) => <option key={name}>{name}</option>)}
        </select>
      </label></p>
      <p><label>City <input value={city} maxLength={80} onChange={(event) => setCity(event.target.value)} /></label></p>
      <p><a href={guidance[country].url}>{guidance[country].label}</a></p>
      {country === 'Netherlands' && <p>If your employer confirms the expat scheme applies, enter the deductions from its adjusted payroll estimate.</p>}
      {fields.map(([key, title]) => <p key={key}><label>{title} (EUR){' '}
        <input inputMode="decimal" type="number" min="0" max="10000000" step="0.01" value={amounts[key]}
          onChange={(event) => setAmounts((previous) => ({ ...previous, [key]: event.target.value }))} />
      </label></p>)}
      <div role="status">
        {result ? <dl>
          <dt>Monthly take-home based on these deductions</dt><dd>{format.format(result.takeHome)}</dd>
          <dt>Remaining after monthly costs{city.trim() ? ` in ${city.trim()}` : ''}</dt><dd>{format.format(result.afterCosts)}</dd>
        </dl> : <p>{complete ? 'Check your amounts. Deductions cannot exceed gross pay.' : 'Enter each amount, using zero where it does not apply.'}</p>}
      </div>
    </fieldset>
  );
}

export default function TakeHomeComparison() {
  return (
    <section aria-labelledby="take-home">
      <h2 id="take-home">Compare monthly take-home and living costs</h2>
      <p>Use figures from an employer payroll estimate or payslip and enter your expected expenses for each city. The comparison uses your figures in euros.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 21rem), 1fr))', gap: '1rem' }}>
        <OfferBudget label="Offer A" />
        <OfferBudget label="Offer B" />
      </div>
    </section>
  );
}
