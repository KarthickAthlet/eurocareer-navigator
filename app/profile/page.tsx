'use client';

import { useEffect, useState, type FormEvent } from 'react';

const storageKey = 'eurocareer.candidate-profile';
const groups = [
  { title: 'Background', fields: [
    { name: 'name', label: 'Name', initial: '' },
    { name: 'nationality', label: 'Nationality', initial: '' },
    { name: 'residence', label: 'Current residence', initial: '' },
    { name: 'experience', label: 'Professional experience', initial: 'Senior frontend software engineering', multiline: true },
    { name: 'education', label: 'Education', initial: '', multiline: true },
    { name: 'skills', label: 'Skills', initial: 'TypeScript, React, Next.js, frontend architecture, web performance, accessibility', multiline: true },
  ] },
  { title: 'Job preferences', fields: [
    { name: 'roles', label: 'Target roles', initial: 'Senior, Lead, Staff or Principal Frontend Engineer' },
    { name: 'countries', label: 'Target countries', initial: 'Germany, Netherlands, Ireland' },
    { name: 'cities', label: 'Preferred cities', initial: '' },
    { name: 'salary', label: 'Salary expectations and currency', initial: '' },
    { name: 'languages', label: 'Languages and proficiency (CEFR)', initial: '' },
    { name: 'workMode', label: 'Remote, hybrid or on-site preferences', initial: '' },
  ] },
  { title: 'Availability and relocation', fields: [
    { name: 'authorization', label: 'Work authorization', initial: '' },
    { name: 'relocation', label: 'Relocation requirements', initial: '', multiline: true },
    { name: 'family', label: 'Family relocation requirements', initial: '', multiline: true },
    { name: 'availability', label: 'Availability and notice period', initial: '' },
  ] },
] as const;

const fields = groups.flatMap(({ fields }) => [...fields]);
type Profile = Record<string, string>;

export default function CandidateProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const defaults: Profile = Object.fromEntries(fields.map(({ name, initial }) => [name, initial]));
    try {
      const saved: Record<string, unknown> | null = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      for (const { name } of fields) {
        const value = saved?.[name];
        if (typeof value === 'string') defaults[name] = value;
      }
    } catch {
      setMessage('The saved profile could not be read. You can enter and save your details again.');
    }
    setProfile(defaults);
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = Object.fromEntries(fields.map(({ name }) => [name, String(data.get(name) ?? '').trim()]));
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setProfile(next);
      setMessage('Profile saved in this browser.');
    } catch {
      setMessage('The profile could not be saved. Your entries are still in the form.');
    }
  }

  const entered = fields.filter(({ name, initial }) => {
    const value = profile?.[name];
    return value && value !== initial;
  }).length;

  return (
    <main>
      <h1>Candidate profile</h1>
      <p>Tell us what you’re looking for. Your profile is stored in this browser.</p>
      {message && <p role="status">{message}</p>}
      {profile === null ? <p>Loading profile…</p> : (
        <form onSubmit={save}>
          <p>{entered} of {fields.length} fields personalized</p>
          {groups.map(({ title, fields: items }) => (
            <fieldset key={title}>
              <legend>{title}</legend>
              {items.map((field) => (
                <p key={field.name}>
                  <label htmlFor={field.name}>{field.label}</label><br />
                  {'multiline' in field
                    ? <textarea id={field.name} name={field.name} defaultValue={profile[field.name]} rows={2} maxLength={1500} />
                    : <input id={field.name} name={field.name} defaultValue={profile[field.name]} maxLength={200} />}
                </p>
              ))}
            </fieldset>
          ))}
          <button type="submit">Save profile</button>
        </form>
      )}
    </main>
  );
}
