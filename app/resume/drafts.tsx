'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import SkillReviewPanel from './skill-review-panel';
import { maxResumeLength, normalizeResumeText, resumeFilename } from './text-file';
import { decodeDrafts, resumeHandoffKey, resumeStorageKey, type ResumeDraft } from './storage';

export default function ResumeDrafts() {
  const [drafts, setDrafts] = useState<ResumeDraft[] | null>(null);
  const [draftRevision, setDraftRevision] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [handoff, setHandoff] = useState('');
  const textInput = useRef<HTMLTextAreaElement>(null);
  const [loadError, setLoadError] = useState(false);
  const selected = drafts?.find((draft) => draft.id === editingId);

  useEffect(() => {
    try {
      setDrafts(decodeDrafts(localStorage.getItem(resumeStorageKey)));
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    try {
      const text = sessionStorage.getItem(resumeHandoffKey);
      if (text) setHandoff(normalizeResumeText(text));
    } catch {
      setMessage('The assistant draft could not be loaded.');
    }
  }, []);

  function persist(next: ResumeDraft[], confirmation: string) {
    try {
      localStorage.setItem(resumeStorageKey, JSON.stringify(next));
      setDrafts(next);
      setDraftRevision((revision) => revision + 1);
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
      setDirty(false);
      setEditingId(null);
      if (!selected && handoff) {
        setHandoff('');
        try {
          sessionStorage.removeItem(resumeHandoffKey);
        } catch {
          // The saved résumé is already in browser storage.
        }
      }
      form.reset();
    }
  }

  async function importText(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    const target = textInput.current;
    if (!file || !target) return;
    if (!file.name.toLowerCase().endsWith('.txt') || file.size > maxResumeLength * 4 + 3) {
      setMessage('Choose a UTF-8 .txt file with no more than 30,000 characters.');
      return;
    }
    const before = target.value;
    if (before.trim() && !window.confirm('Replace the text in the editor with this file? The current editor text will be lost unless it is saved as a draft.')) return;
    try {
      const text = normalizeResumeText(await file.text());
      if (textInput.current !== target || target.value !== before) return;
      target.value = text;
      setDirty(true);
      target.focus();
      setMessage('Text loaded into the editor. Review it before saving the draft.');
    } catch {
      setMessage('Could not read this file as résumé text.');
    }
  }

  function download(draft: ResumeDraft) {
    const url = URL.createObjectURL(new Blob([draft.text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = resumeFilename(draft.title);
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (loadError) return <p role="alert">Résumé drafts could not be loaded. Reload the page to try again.</p>;
  if (!drafts) return <p>Loading résumé drafts…</p>;

  return (
    <>
      <form key={selected?.id ?? (handoff ? 'assistant-draft' : 'new')} onChange={() => setDirty(true)} onSubmit={save}>
        <fieldset>
          <legend>{selected ? 'Edit draft' : 'New draft'}</legend>
          <p><label htmlFor="draft-title">Draft name</label><br />
            <input id="draft-title" name="title" defaultValue={selected?.title} maxLength={120} required /></p>
          <p><label htmlFor="draft-file">Load text from a .txt file (optional, replaces the editor text)</label><br />
            <input type="file" id="draft-file" accept=".txt,text/plain" onChange={importText} /></p>
          <p><label htmlFor="draft-text">Résumé text</label><br />
            <textarea ref={textInput} id="draft-text" name="text" defaultValue={selected?.text ?? handoff} maxLength={maxResumeLength} rows={12} required /></p>
          <button type="submit">Save draft</button>{' '}
          {selected && <button type="button" onClick={() => {
            if (dirty && !window.confirm('Discard unsaved résumé changes?')) return;
            setDirty(false);
            setEditingId(null);
          }}>Cancel edit</button>}
        </fieldset>
      </form>
      <p role="status">{message}</p>
      <h2>Saved drafts</h2>
      {drafts.length === 0 ? <p>No résumé drafts saved yet.</p> : (
        <ul>
          {drafts.map((draft) => (
            <li key={draft.id}>
              <strong>{draft.title}</strong>{' '}
              <button type="button" aria-label={`Edit ${draft.title}`} onClick={() => {
                if (editingId === draft.id || (dirty && !window.confirm('Discard unsaved résumé changes?'))) return;
                setDirty(false);
                setEditingId(draft.id);
              }}>Edit</button>{' '}
              <button type="button" aria-label={`Download ${draft.title}`} onClick={() => download(draft)}>Download .txt</button>{' '}
              <button type="button" aria-label={`Remove ${draft.title}`} onClick={() => {
                if (!window.confirm(`Remove the résumé draft “${draft.title}”?`)) return;
                if (persist(drafts.filter((item) => item.id !== draft.id), 'Résumé draft removed.') && selected?.id === draft.id) {
                  setDirty(false);
                  setEditingId(null);
                }
              }}>Remove</button>
            </li>
          ))}
        </ul>
      )}
      <SkillReviewPanel key={draftRevision} drafts={drafts} />
    </>
  );
}
