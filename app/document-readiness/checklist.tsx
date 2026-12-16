'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { formatDay } from '../../lib/dates/friendly';

type Item = { id: string; label: string; expiry: string; ready: boolean };
const key = 'eurocareer.document-readiness';

function isItem(value: unknown): value is Item {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<Item>;
  return typeof item.id === 'string' && typeof item.label === 'string' &&
    typeof item.expiry === 'string' && typeof item.ready === 'boolean';
}

export default function DocumentChecklist() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
      setItems(Array.isArray(value) ? value.filter(isItem) : []);
    } catch {
      setMessage('Could not load the checklist. Reload to try again.');
    }
  }, []);

  function save(next: Item[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setItems(next);
      setMessage('');
      return true;
    } catch {
      setMessage('Could not save the checklist in this browser.');
      return false;
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!items) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const label = String(fields.get('label') ?? '').trim();
    if (!label) {
      setMessage('Enter a document name.');
      return;
    }
    const expiry = String(fields.get('expiry') ?? '');
    if (save([...items, { id: crypto.randomUUID(), label, expiry, ready: false }])) form.reset();
  }

  return (
    <>
      {message && <p role="status">{message}</p>}
      <form onSubmit={add}>
        <fieldset disabled={items === null}>
          <legend>Add a document to check</legend>
          <p><label htmlFor="document-label">Document name</label>{' '}
            <input id="document-label" name="label" maxLength={120} required /></p>
          <p><label htmlFor="document-expiry">Expiry date (optional)</label>{' '}
            <input id="document-expiry" name="expiry" type="date" /></p>
          <button type="submit">Add document</button>
        </fieldset>
      </form>
      {items?.length === 0 && <p>No documents added yet.</p>}
      {!!items?.length && (
        <>
          <p role="status">{items.filter(({ ready }) => ready).length} of {items.length} documents ready</p>
          <ul>
            {items.map((item) => (
              <li key={item.id}>
                <label>
                  <input type="checkbox" checked={item.ready} onChange={(event) => {
                    const ready = event.currentTarget.checked;
                    save(items.map((row) => row.id === item.id ? { ...row, ready } : row));
                  }} />{' '}
                  {item.label} ready
                </label>{' '}
                {item.expiry && <>· Expires <time dateTime={item.expiry}>{formatDay(item.expiry)}</time>{' '}</>}
                <button type="button" aria-label={`Remove ${item.label}`} onClick={() =>
                  save(items.filter(({ id }) => id !== item.id))
                }>Remove</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
