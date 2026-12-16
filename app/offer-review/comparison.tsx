'use client';

import './offer-ui.css';

import { useState, type FormEvent } from 'react';

const empty = (value: FormDataEntryValue | null) => value === null || String(value).trim() === '';
import { priorities, scorePriorities } from './priorities';

type Offer = { name: string; base: number; bonus: number; location: string; terms: string; priorityScore: number | null };
const currencies = ['EUR', 'GBP', 'USD', 'CHF'] as const;

export default function OfferComparison() {
  const [result, setResult] = useState<{ currency: string; offers: Offer[] } | null>(null);

  // Recalculated on every edit, so the summary always matches what is entered.
  function compare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const bases = ['a', 'b'].map((id) => fields.get(`base-${id}`));
    if (bases.some(empty) || bases.some((value) => !(Number(value) >= 0))) { setResult(null); return; }
    const weights = priorities.map((_, index) => Number(fields.get(`weight-${index}`)));
    const offers = ['a', 'b'].map((id) => ({
      name: String(fields.get(`name-${id}`)).trim() || (id === 'a' ? 'Offer A' : 'Offer B'),
      base: Number(fields.get(`base-${id}`)),
      bonus: empty(fields.get(`bonus-${id}`)) ? 0 : Number(fields.get(`bonus-${id}`)),
      location: String(fields.get(`location-${id}`)).trim(),
      terms: String(fields.get(`terms-${id}`)).trim(),
      priorityScore: scorePriorities(weights, priorities.map((_, index) => {
        const rating = fields.get(`rating-${id}-${index}`);
        return rating ? Number(rating) : null;
      })),
    }));
    setResult({ currency: String(fields.get('currency')), offers });
  }

  const money = result && new Intl.NumberFormat('en', { style: 'currency', currency: result.currency });

  return (
    <section aria-labelledby="compare-offers">
      <h2 id="compare-offers">Compare two offers</h2>
      <p>Enter annual gross amounts in the same currency. The total includes the target bonus, which can vary. The summary updates as you type.</p>
      <div className="offer-summary" aria-live="polite">
        {result && money ? (
          <ul>
            {result.offers.map((offer, index) => (
              <li key={index}>
                <span className="offer-summary-name">{offer.name}</span>
                <span><span className="offer-summary-label">Total at target</span> {money.format(offer.base + offer.bonus)}</span>
                <span><span className="offer-summary-label">Priority fit</span> {offer.priorityScore === null ? 'Not scored' : `${offer.priorityScore.toFixed(1)} / 5`}</span>
              </li>
            ))}
          </ul>
        ) : <p>Enter the annual base pay for both offers to see them side by side.</p>}
      </div>
      <form onSubmit={compare} onInput={compare} onChange={compare}>
        <p className="offer-currency"><label htmlFor="offer-currency">Currency</label>{' '}
          <select id="offer-currency" name="currency">
            {currencies.map((currency) => <option key={currency}>{currency}</option>)}
          </select>
        </p>
        <fieldset>
          <legend>Your priorities (optional)</legend>
          <p>Choose how much each priority matters, then rate each offer from 1 to 5.</p>
          {priorities.map((priority, index) => (
            <p key={priority}><label htmlFor={`weight-${index}`}>{priority}</label>{' '}
              <select id={`weight-${index}`} name={`weight-${index}`} defaultValue="0">
                <option value="0">Exclude</option>
                <option value="1">Somewhat important</option>
                <option value="2">Important</option>
                <option value="3">Very important</option>
              </select>
            </p>
          ))}
        </fieldset>
        <div className="offer-columns">
        {['a', 'b'].map((id) => (
          <fieldset key={id}>
            <legend>{id === 'a' ? 'Offer A' : 'Offer B'}</legend>
            <p><label htmlFor={`name-${id}`}>Employer</label><br /><input id={`name-${id}`} name={`name-${id}`} maxLength={120} /></p>
            <p><label htmlFor={`base-${id}`}>Annual base pay</label><br /><input id={`base-${id}`} name={`base-${id}`} type="number" required min={0} max={1000000000} step="0.01" /></p>
            <p><label htmlFor={`bonus-${id}`}>Annual target bonus (optional)</label><br /><input id={`bonus-${id}`} name={`bonus-${id}`} type="number" min={0} max={1000000000} step="0.01" /></p>
            <p><label htmlFor={`location-${id}`}>Location and work arrangement</label><br /><input id={`location-${id}`} name={`location-${id}`} maxLength={160} /></p>
            <p><label htmlFor={`terms-${id}`}>Relocation, benefits, and questions</label><br /><textarea id={`terms-${id}`} name={`terms-${id}`} rows={2} maxLength={500} /></p>
            {priorities.map((priority, index) => (
              <p key={priority}>
                <label htmlFor={`rating-${id}-${index}`}>{priority} rating<span className="visually-hidden"> (Offer {id.toUpperCase()})</span></label>{' '}
                <select id={`rating-${id}-${index}`} name={`rating-${id}-${index}`}>
                  <option value="">Unrated</option>
                  {[1, 2, 3, 4, 5].map((rating) => <option key={rating}>{rating}</option>)}
                </select>
              </p>
            ))}
          </fieldset>
        ))}
        </div>
      </form>
      {result && money && (
        <div role="region" aria-label="Offer comparison results">
          <h3>Annual compensation</h3>
          <table>
            <thead><tr><th scope="col">Offer</th><th scope="col">Base</th><th scope="col">Target bonus</th><th scope="col">Total at target</th></tr></thead>
            <tbody>
              {result.offers.map((offer, index) => (
                <tr key={index}>
                  <th scope="row">{offer.name}</th>
                  <td>{money.format(offer.base)}</td>
                  <td>{money.format(offer.bonus)}</td>
                  <td>{money.format(offer.base + offer.bonus)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Priority fit</h3>
          <p>Weighted average of your ratings. Select at least one priority and rate every selected priority for an offer to get its score.</p>
          <ul>
            {result.offers.map((offer, index) => (
              <li key={index}>{offer.name} · {offer.priorityScore === null ? 'No score yet' : `${offer.priorityScore.toFixed(1)} / 5`}</li>
            ))}
          </ul>
          {result.offers.map((offer, index) => (offer.location || offer.terms) && (
            <section key={index} aria-label={offer.name}>
              <h3>{offer.name}</h3>
              {offer.location && <p>{offer.location}</p>}
              {offer.terms && <p>{offer.terms}</p>}
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
