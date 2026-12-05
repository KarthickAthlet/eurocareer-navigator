'use client';

import { useEffect, useState, type FormEvent } from 'react';

type Shortcut = { label: string; url: string };
const storageKey = 'eurocareer.search-shortcuts';

function externalUrl(value: unknown) {
  if (typeof value !== 'string' || value.length > 2048) return;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {}
}

export default function SearchShortcuts() {
  const [items, setItems] = useState<Shortcut[] | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      setItems(Array.isArray(saved) ? saved.flatMap((item) => {
        const url = externalUrl(item?.url);
        return url && typeof item.label === 'string' && item.label.trim() && item.label.length <= 80
          ? [{ url, label: item.label }] : [];
      }).slice(0, 20) : []);
    } catch {
      setItems([]);
      setError('Saved shortcuts could not be read.');
    }
  }, []);

  function save(next: Shortcut[], success: string) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setItems(next);
      setMessage(success);
      setError('');
      return true;
    } catch {
      setMessage('');
      setError('Shortcuts could not be saved in this browser.');
      return false;
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!items || items.length >= 20) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const label = String(fields.get('label') ?? '').trim();
    const url = externalUrl(String(fields.get('url') ?? '').trim());
    setMessage('');
    if (!label || !url) {
      setError('Enter a name and a valid HTTPS search link.');
      return;
    }
    if (items.some((item) => item.url === url)) {
      setError('That search link is already saved.');
      return;
    }
    if (save([...items, { label, url }], 'Search shortcut saved.')) form.reset();
  }

  return (
    <section aria-labelledby="search-shortcuts-heading">
      <h2 id="search-shortcuts-heading">External search shortcuts</h2>
      <p>Paste a search link from a job site you use. Shortcuts are saved in this browser.</p>
      {items && (
        <>
          <form onSubmit={add}>
            <p><label htmlFor="shortcut-label">Shortcut name</label>{' '}
              <input id="shortcut-label" name="label" maxLength={80} required /></p>
            <p><label htmlFor="shortcut-url">Search URL</label>{' '}
              <input id="shortcut-url" name="url" type="url" maxLength={2048} required /></p>
            <button type="submit" disabled={items.length >= 20}>Add shortcut</button>
          </form>
          {items.length >= 20 && <p>Remove a shortcut before adding another.</p>}
          {items.length > 0 && (
            <ul>
              {items.map(({ label, url }, index) => (
                <li key={`${url}:${index}`}>
                  <a href={url}>{label}</a>{' '}
                  <button type="button" aria-label={`Remove shortcut ${label}`}
                    onClick={() => save(items.filter((_, position) => position !== index), 'Search shortcut removed.')}>Remove</button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <p role="status">{message}</p>
    </section>
  );
}
