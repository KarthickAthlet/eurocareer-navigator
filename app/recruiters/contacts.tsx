'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { formatDay } from '../../lib/dates/friendly';

type Contact = {
  id: string;
  name: string;
  company: string;
  email: string;
  notes: string;
  followUp: string;
};

const storageKey = 'eurocareer.recruiter-contacts';

function isContact(value: unknown): value is Contact {
  if (!value || typeof value !== 'object') return false;
  const contact = value as Partial<Contact>;
  return [contact.id, contact.name, contact.company, contact.email, contact.notes, contact.followUp]
    .every((field) => typeof field === 'string');
}

export default function RecruiterContacts() {
  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [message, setMessage] = useState('');
  const nameInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      setContacts(Array.isArray(saved) ? saved.filter(isContact) : []);
    } catch {
      setContacts([]);
      setMessage('Saved recruiter contacts could not be read.');
    }
  }, []);

  useEffect(() => {
    if (editing) nameInput.current?.focus();
  }, [editing]);

  function persist(next: Contact[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setContacts(next);
      return true;
    } catch {
      setMessage('Could not save changes in this browser.');
      return false;
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!contacts) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = String(fields.get('name') ?? '').trim();
    if (!name) {
      setMessage('Enter a contact name.');
      return;
    }
    const contact: Contact = {
      id: editing?.id ?? crypto.randomUUID(),
      name,
      company: String(fields.get('company') ?? '').trim(),
      email: String(fields.get('email') ?? '').trim(),
      notes: String(fields.get('notes') ?? '').trim(),
      followUp: String(fields.get('follow-up') ?? ''),
    };
    const next = editing ? contacts.map((item) => item.id === contact.id ? contact : item) : [contact, ...contacts];
    if (!persist(next)) return;
    setEditing(null);
    form.reset();
    setMessage('Contact saved.');
  }

  if (contacts === null) return <p>Loading contacts…</p>;

  return (
    <>
      {message && <p role="status">{message}</p>}
      <form key={editing?.id ?? 'add'} onSubmit={save}>
        <fieldset>
          <legend>{editing ? 'Edit contact' : 'Add a contact'}</legend>
          <p><label htmlFor="recruiter-name">Name</label><br />
            <input ref={nameInput} id="recruiter-name" name="name" required maxLength={120} defaultValue={editing?.name} />
          </p>
          <p><label htmlFor="recruiter-company">Company (optional)</label><br />
            <input id="recruiter-company" name="company" maxLength={120} defaultValue={editing?.company} />
          </p>
          <p><label htmlFor="recruiter-email">Email (optional)</label><br />
            <input id="recruiter-email" name="email" type="email" maxLength={254} defaultValue={editing?.email} />
          </p>
          <p><label htmlFor="recruiter-notes">Conversation notes (optional)</label><br />
            <textarea id="recruiter-notes" name="notes" rows={4} maxLength={2000} defaultValue={editing?.notes} />
          </p>
          <p><label htmlFor="recruiter-follow-up">Follow-up date (optional)</label><br />
            <input id="recruiter-follow-up" name="follow-up" type="date" defaultValue={editing?.followUp} />
          </p>
          <button type="submit">Save contact</button>{' '}
          {editing && <button type="button" onClick={() => setEditing(null)}>Cancel</button>}
        </fieldset>
      </form>
      <h2>Saved contacts</h2>
      {contacts.length === 0 ? <p>No recruiter contacts saved yet.</p> : (
        <ul>
          {contacts.map((contact) => (
            <li key={contact.id}>
              <h3>{contact.name}{contact.company && ` · ${contact.company}`}</h3>
              {contact.email && <p>{contact.email}</p>}
              {contact.notes && <p>{contact.notes}</p>}
              {/^\d{4}-\d{2}-\d{2}$/.test(contact.followUp) && (
                <p>Follow up on <time dateTime={contact.followUp}>{formatDay(contact.followUp)}</time></p>
              )}
              <button type="button" aria-label={`Edit ${contact.name}`} onClick={() => setEditing(contact)}>Edit</button>{' '}
              <button type="button" aria-label={`Remove ${contact.name}`} onClick={() => {
                if (persist(contacts.filter((item) => item.id !== contact.id))) {
                  if (editing?.id === contact.id) setEditing(null);
                  setMessage('Contact removed.');
                }
              }}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
