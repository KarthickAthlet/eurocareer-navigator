'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { countries, readCityShortlist } from './destinations';
import './explorer.css';

const permitAuthorities: Record<string, string> = {
  Germany: 'Make it in Germany',
  Netherlands: 'Immigration and Naturalisation Service (IND)',
  Ireland: 'Department of Enterprise, Tourism and Employment',
};

const storageKey = 'eurocareer.city-shortlist';

export default function CityExplorer() {
  const [shortlist, setShortlist] = useState<string[] | null>(null);
  const [onlySaved, setOnlySaved] = useState(false);
  const [country, setCountry] = useState('All');
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      setShortlist(readCityShortlist(localStorage.getItem(storageKey)));
    } catch {
      setShortlist([]);
      setError('Could not read the shortlist from this browser.');
    }
  }, []);

  function toggle(id: string, checked: boolean) {
    if (!shortlist) return;
    const next = checked ? [...new Set([...shortlist, id])] : shortlist.filter((city) => city !== id);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setShortlist(next);
      setError('');
    } catch {
      setError('Could not save the shortlist in this browser.');
    }
  }

  return (
    <>
      <div className="destination-toolbar">
        <div className="destination-filter" role="group" aria-label="Country">
          {['All', ...countries.map(({ name }) => name)].map((name) => (
            <button key={name} type="button" aria-pressed={country === name} onClick={() => setCountry(name)}>{name}</button>
          ))}
        </div>
        <label>
          <input type="checkbox" checked={onlySaved} disabled={shortlist === null}
            onChange={(event) => setOnlySaved(event.currentTarget.checked)} />{' '}
          Shortlisted only
        </label>
        {shortlist && <p role="status" className="shortlist-count">{shortlist.length === 1 ? '1 city shortlisted' : `${shortlist.length} cities shortlisted`}</p>}
      </div>
      {error && <p role="alert">{error}</p>}
      {onlySaved && shortlist?.length === 0 && <p>Your shortlist is empty. Show all cities to add one.</p>}
      {countries.filter(({ name }) => country === 'All' || name === country).map(({ name, cities }) => {
        const visible = cities.filter(({ id }) => !onlySaved || shortlist?.includes(id));
        return visible.length > 0 && (
          <section key={name} aria-labelledby={`country-${name}`}>
            <h2 id={`country-${name}`}>{name}</h2>
            <ul className="city-cards">
              {visible.map(({ id, name: city, official }) => {
                const saved = shortlist?.includes(id) ?? false;
                return (
                  <li key={id} data-saved={saved || undefined}>
                    <div className="city-card-head">
                      <h3>{city}</h3>
                      <button type="button" aria-pressed={saved} disabled={shortlist === null} onClick={() => toggle(id, !saved)}>
                        {saved ? 'Shortlisted' : 'Shortlist'}<span className="visually-hidden"> {city}</span>
                      </button>
                    </div>
                    <p className="city-permit">Work permits: <Link href={`/work-permits#${name.toLowerCase()}`}>{permitAuthorities[name]}</Link></p>
                    <p className="city-links">
                      <Link href={{ pathname: '/jobs', query: { location: city } }}>Search jobs in {city}</Link>
                      <a href={official}>Official city services<span className="visually-hidden"> for {city}</span></a>
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
