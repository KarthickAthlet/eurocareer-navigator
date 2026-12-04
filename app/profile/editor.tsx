'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { saveAccountProfile } from './actions';
import { fields, groups, readProfile, type Profile } from './fields';

const storageKey = 'eurocareer.candidate-profile';

export default function ProfileEditor({ mode, initialProfile }: {
  mode: 'browser' | 'account';
  initialProfile: Profile;
}) {
  const [profile, setProfile] = useState(initialProfile);
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState('');
  const [hasLocalProfile, setHasLocalProfile] = useState(false);
  const [ready, setReady] = useState(mode === 'account');
  const [saving, setSaving] = useState(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (mode === 'browser') {
        setProfile(saved ? readProfile(JSON.parse(saved)) : Object.fromEntries(fields.map(({ name, initial }) => [name, initial])));
      } else {
        setHasLocalProfile(saved !== null);
      }
    } catch {
      setMessage('The browser profile could not be read.');
    } finally {
      setReady(true);
    }
  }, [mode]);

  function importBrowserProfile() {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return;
      const browserProfile = readProfile(JSON.parse(saved));
      setProfile((current) => ({
        ...browserProfile,
        ...Object.fromEntries(Object.entries(current).filter(([, value]) => value.trim())),
      }));
      setMessage('Browser details filled empty fields. Review them, then save to your account.');
    } catch {
      setMessage('The browser profile could not be read.');
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      if (mode === 'account') {
        const { error } = await saveAccountProfile(profile);
        setMessage(error ?? 'Profile saved to your account.');
      } else {
        localStorage.setItem(storageKey, JSON.stringify(readProfile(profile)));
        setMessage('Profile saved in this browser.');
      }
    } catch {
      setMessage('Your profile could not be saved. Your entries are still in the form.');
    } finally {
      setSaving(false);
    }
  }

  const completed = fields.filter(({ name }) => profile[name]?.trim()).length;
  const current = groups[step];

  return (
    <main>
      <h1>Candidate profile</h1>
      <p>{mode === 'account' ? 'Save your preferences to your EuroCareer account.' : 'Your profile is stored in this browser.'}</p>
      {hasLocalProfile && (
        <p><button type="button" disabled={saving} onClick={importBrowserProfile}>Fill empty fields from this browser</button></p>
      )}
      <div role="status">{message}</div>
      {!ready ? <p>Loading profile…</p> : (
        <form onSubmit={save}>
          <p>{completed} of {fields.length} profile fields filled</p>
          <h2 ref={stepHeading} tabIndex={-1}>Step {step + 1} of {groups.length} · {current.title}</h2>
          <fieldset disabled={saving}>
            <legend>{current.title}</legend>
            {current.fields.map((field) => {
              const props = {
                id: field.name,
                name: field.name,
                value: profile[field.name] ?? '',
                onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                  const value = event.currentTarget.value;
                  setProfile((previous) => ({ ...previous, [field.name]: value }));
                },
              };
              return (
                <p key={field.name}>
                  <label htmlFor={field.name}>{field.label}</label><br />
                  {'multiline' in field
                    ? <textarea {...props} rows={2} maxLength={1500} />
                    : <input {...props} maxLength={200} />}
                </p>
              );
            })}
          </fieldset>
          <p>
            <button type="button" disabled={step === 0 || saving} onClick={() => {
              setStep(step - 1);
              stepHeading.current?.focus();
            }}>Back</button>{' '}
            <button type="button" disabled={step === groups.length - 1 || saving} onClick={() => {
              setStep(step + 1);
              stepHeading.current?.focus();
            }}>Next</button>{' '}
            <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
          </p>
        </form>
      )}
    </main>
  );
}
