'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { decodeDrafts, resumeStorageKey, type ResumeDraft } from './storage';

export default function ResumeDrafts() {
  const [drafts, setDrafts] = useState<ResumeDraft[] | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [loadError, setLoadError] = useState(false);
  const selected = drafts?.find((draft) => draft.id === editingId);

  useEffect(() => {
    try {
      setDrafts(decodeDrafts(localStorage.getItem(resumeStorageKey)));
    } catch {
      setLoadError(true);
    }
  }, []);

  function persist(next: ResumeDraft[], confirmation: string) {
    try {
      localStorage.setItem(resumeStorageKey, JSON.stringify(next));
      setDrafts(next);
      setMessage(confirmation);
      return true;
    } catch {
      setMessage('Drafts could not be saved in this browser.');
      return false;
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!drafts) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get('title') ?? '').trim();
    const text = String(data.get('text') ?? '').trim();
    if (!title || !text) {
      setMessage('Enter a name and résumé text.');
      return;
    }

    const draft = { id: selected?.id ?? crypto.randomUUID(), title, text };
    const next = selected ? drafts.map((item) => item.id === selected.id ? draft : item) : [draft, ...drafts];
    if (persist(next, 'Résumé draft saved.')) {
      setEditingId(null);
      form.reset();
    }
  }

  if (loadError) return <p role="alert">Résumé drafts could not be loaded. Reload the page to try again.</p>;
  if (!drafts) return <p>Loading résumé drafts…</p>;

  return (
    <>
      <form key={selected?.id ?? 'new'} onSubmit={save}>
        <fieldset>
          <legend>{selected ? 'Edit draft' : 'New draft'}</legend>
          <p><label htmlFor="draft-title">Draft name</label><br />
            <input id="draft-title" name="title" defaultValue={selected?.title} maxLength={120} required /></p>
          <p><label htmlFor="draft-text">Résumé text</label><br />
            <textarea id="draft-text" name="text" defaultValue={selected?.text} maxLength={30000} rows={12} required /></p>
          <button type="submit">Save draft</button>{' '}
          {selected && <button type="button" onClick={() => setEditingId(null)}>Cancel edit</button>}
        </fieldset>
      </form>
      <p role="status">{message}</p>
      <h2>Saved drafts</h2>
      {drafts.length === 0 ? <p>No résumé drafts saved yet.</p> : (
        <ul>
          {drafts.map((draft) => (
            <li key={draft.id}>
              <strong>{draft.title}</strong>{' '}
              <button type="button" aria-label={`Edit ${draft.title}`} onClick={() => setEditingId(draft.id)}>Edit</button>{' '}
              <button type="button" aria-label={`Remove ${draft.title}`} onClick={() => {
                if (persist(drafts.filter((item) => item.id !== draft.id), 'Résumé draft removed.') && selected?.id === draft.id) {
                  setEditingId(null);
                }
              }}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
