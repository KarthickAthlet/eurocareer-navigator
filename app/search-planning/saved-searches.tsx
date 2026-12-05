'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

type Search = { title: string; location: string };
const storageKey = 'eurocareer.saved-job-searches';
const limit = 12;

function isSearch(value: unknown): value is Search {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return typeof item.title === 'string' && item.title.length <= 80
    && typeof item.location === 'string' && item.location.length <= 80
    && Boolean(item.title || item.location);
}

export default function SavedSearches() {
  const [searches, setSearches] = useState<Search[] | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      setSearches(Array.isArray(stored) ? stored.filter(isSearch).slice(0, limit) : []);
    } catch {
      setSearches([]);
      setStorageError(true);
    }
  }, []);

  function save(next: Search[]) {
    setSearches(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  return (
    <section aria-labelledby="saved-searches-heading">
      <h3 id="saved-searches-heading">Saved searches</h3>
      <p>Save up to {limit} searches in this browser. Open one to run it again.</p>
      {storageError && <p role="alert">These searches could not be loaded from or saved to browser storage.</p>}
      {searches && (
        <>
          <form onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(form);
            const title = String(data.get('title') ?? '').trim();
            const location = String(data.get('location') ?? '').trim();
            if (!title && !location) {
              setMessage('Enter a job title or location.');
              return;
            }
            if (searches.some((item) => item.title === title && item.location === location)) {
              setMessage('You already saved that search.');
              return;
            }
            if (searches.length >= limit) return;
            save([...searches, { title, location }]);
            form.reset();
            setMessage('Search added to your list.');
          }}>
            <p><label htmlFor="saved-search-title">Job title</label>{' '}
              <input id="saved-search-title" name="title" maxLength={80} /></p>
            <p><label htmlFor="saved-search-location">Location</label>{' '}
              <input id="saved-search-location" name="location" maxLength={80} /></p>
            <button type="submit" disabled={searches.length >= limit}>Save search</button>
          </form>
          <p role="status">{message}</p>
          {searches.length >= limit && <p>Remove a saved search to make room for another.</p>}
          {searches.length > 0 ? (
            <ul>
              {searches.map((item, index) => {
                const label = [item.title, item.location].filter(Boolean).join(' · ');
                return (
                  <li key={index}>
                    <Link href={{ pathname: '/jobs', query: item }}>{label}</Link>{' '}
                    <button type="button" aria-label={`Remove search: ${label}`}
                      onClick={() => {
                        save(searches.filter((_, i) => i !== index));
                        setMessage('Search removed.');
                      }}>Remove</button>
                  </li>
                );
              })}
            </ul>
          ) : <p>No saved searches yet.</p>}
        </>
      )}
    </section>
  );
}
