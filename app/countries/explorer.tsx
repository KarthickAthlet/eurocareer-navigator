'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { countries, readCityShortlist } from './destinations';

const storageKey = 'eurocareer.city-shortlist';

export default function CityExplorer() {
  const [shortlist, setShortlist] = useState<string[] | null>(null);
  const [onlySaved, setOnlySaved] = useState(false);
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
      <p><label>
        <input type="checkbox" checked={onlySaved} disabled={shortlist === null}
          onChange={(event) => setOnlySaved(event.currentTarget.checked)} />{' '}
        Show shortlisted cities only
      </label></p>
      {shortlist && <p role="status">{shortlist.length} shortlisted</p>}
      {error && <p role="alert">{error}</p>}
      {onlySaved && shortlist?.length === 0 && <p>Your shortlist is empty. Show all cities to add one.</p>}
      {countries.map(({ name, cities }) => {
        const visible = cities.filter(({ id }) => !onlySaved || shortlist?.includes(id));
        return visible.length > 0 && (
          <section key={name} aria-label={name}>
            <h2>{name}</h2>
            <ul>
              {visible.map(({ id, name: city, official }) => (
                <li key={id}>
                  <h3>{city}</h3>
                  <p><a href={official}>{city} official city services</a>{' · '}
                    <Link href={{ pathname: '/jobs', query: { location: city } }}>Search jobs in {city}</Link>
                  </p>
                  <p><label>
                    <input type="checkbox" checked={shortlist?.includes(id) ?? false} disabled={shortlist === null}
                      onChange={(event) => toggle(id, event.currentTarget.checked)} />{' '}
                    Shortlist {city}
                  </label></p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
