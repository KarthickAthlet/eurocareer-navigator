'use client';

import { useEffect, useState } from 'react';

const storageKey = 'eurocareer.relocation-checklist';
const phases = [
  { title: 'Before booking', tasks: [
    { id: 'start', label: 'Confirm the start date and any employer paperwork' },
    { id: 'budget', label: 'Estimate travel, temporary housing, and deposit costs' },
    { id: 'documents', label: 'List the documents you need to carry' },
  ] },
  { title: 'Before travelling', tasks: [
    { id: 'housing', label: 'Arrange temporary accommodation' },
    { id: 'travel', label: 'Plan your route from the airport or station' },
    { id: 'contacts', label: 'Save employer and accommodation contact details' },
  ] },
  { title: 'After arrival', tasks: [
    { id: 'appointments', label: 'Schedule any appointments needed for your move' },
    { id: 'commute', label: 'Check transport to your workplace' },
    { id: 'expenses', label: 'Review expenses against your relocation budget' },
  ] },
];
const tasks = phases.flatMap(({ tasks }) => tasks);

export default function RelocationPlanner() {
  const [completed, setCompleted] = useState<string[] | null>(null);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      setCompleted(Array.isArray(saved) ? tasks.filter(({ id }) => saved.includes(id)).map(({ id }) => id) : []);
    } catch {
      setCompleted([]);
      setStorageError(true);
    }
  }, []);

  function toggle(id: string, checked: boolean) {
    if (!completed) return;
    const next = checked ? [...completed, id] : completed.filter((item) => item !== id);
    setCompleted(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  return (
    <section aria-labelledby="move-plan">
      <h2 id="move-plan">Relocation checklist</h2>
      <p>Use these general moving tasks to plan your next steps. Progress is saved in this browser.</p>
      {storageError && <p role="alert">Browser storage is unavailable or unreadable. Progress may be lost on reload.</p>}
      {completed === null ? <p>Loading checklist…</p> : (
        <>
          <p role="status">{completed.length} of {tasks.length} tasks complete</p>
          {phases.map(({ title, tasks }) => (
            <fieldset key={title}>
              <legend>{title}</legend>
              {tasks.map(({ id, label }) => (
                <p key={id}>
                  <label>
                    <input type="checkbox" checked={completed.includes(id)} onChange={(event) => toggle(id, event.currentTarget.checked)} />{' '}
                    {label}
                  </label>
                </p>
              ))}
            </fieldset>
          ))}
        </>
      )}
    </section>
  );
}
