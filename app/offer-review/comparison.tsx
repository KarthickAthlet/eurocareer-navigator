'use client';

import { useState, type FormEvent } from 'react';

type Offer = { name: string; base: number; bonus: number; location: string; terms: string };
const currencies = ['EUR', 'GBP', 'USD', 'CHF'] as const;

export default function OfferComparison() {
  const [result, setResult] = useState<{ currency: string; offers: Offer[] } | null>(null);

  function compare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const offers = ['a', 'b'].map((id) => ({
      name: String(fields.get(`name-${id}`)).trim() || (id === 'a' ? 'Offer A' : 'Offer B'),
      base: Number(fields.get(`base-${id}`)),
      bonus: Number(fields.get(`bonus-${id}`)),
      location: String(fields.get(`location-${id}`)).trim(),
      terms: String(fields.get(`terms-${id}`)).trim(),
    }));
    setResult({ currency: String(fields.get('currency')), offers });
  }

  const money = result && new Intl.NumberFormat('en', { style: 'currency', currency: result.currency });

  return (
    <section aria-labelledby="compare-offers">
      <h2 id="compare-offers">Compare two offers</h2>
      <p>Enter annual gross amounts in the same currency. The total includes the target bonus, which can vary.</p>
      <form onSubmit={compare} onChange={() => setResult(null)}>
        <label htmlFor="offer-currency">Currency</label>{' '}
        <select id="offer-currency" name="currency">
          {currencies.map((currency) => <option key={currency}>{currency}</option>)}
        </select>
        {['a', 'b'].map((id) => (
          <fieldset key={id}>
            <legend>{id === 'a' ? 'Offer A' : 'Offer B'}</legend>
            <p><label htmlFor={`name-${id}`}>Employer</label><br /><input id={`name-${id}`} name={`name-${id}`} maxLength={120} /></p>
            <p><label htmlFor={`base-${id}`}>Annual base pay</label><br /><input id={`base-${id}`} name={`base-${id}`} type="number" required min={0} max={1000000000} step="0.01" /></p>
            <p><label htmlFor={`bonus-${id}`}>Annual target bonus (optional)</label><br /><input id={`bonus-${id}`} name={`bonus-${id}`} type="number" min={0} max={1000000000} step="0.01" /></p>
            <p><label htmlFor={`location-${id}`}>Location and work arrangement</label><br /><input id={`location-${id}`} name={`location-${id}`} maxLength={160} /></p>
            <p><label htmlFor={`terms-${id}`}>Relocation, benefits, and questions</label><br /><textarea id={`terms-${id}`} name={`terms-${id}`} rows={2} maxLength={500} /></p>
          </fieldset>
        ))}
        <p><button type="submit">Compare offers</button></p>
      </form>
      {result && money && (
        <div role="region" aria-live="polite" aria-label="Offer comparison results">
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
