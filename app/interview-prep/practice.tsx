'use client';

import { useEffect, useState, type FormEvent } from 'react';

const storageKey = 'eurocareer.interview-practice';
const prompts = [
  { id: 'architecture', title: 'Frontend architecture', question: 'Design a shared component platform for several product teams. Explain how you would handle ownership, versioning, accessibility, and rollout.' },
  { id: 'performance', title: 'Web performance', question: 'A release makes a key page slower on mobile. How would you isolate the cause, choose a fix, and verify the result?' },
  { id: 'leadership', title: 'Technical leadership', question: 'Describe a disagreement about a technical decision. How did you compare the options, bring people along, and measure the outcome?' },
] as const;

const checklist = [
  'I explained the context and constraints.',
  'I described my own contribution.',
  'I explained a trade-off or alternative.',
  'I gave an outcome and how I verified it.',
];

type Draft = { notes: string; reviewed: number[] };

export default function InterviewPractice() {
  const [selected, setSelected] = useState<string>(prompts[0].id);
  const [drafts, setDrafts] = useState<Record<string, Draft> | null>(null);
  const [message, setMessage] = useState('');
  const prompt = prompts.find(({ id }) => id === selected) ?? prompts[0];

  useEffect(() => {
    const restored: Record<string, Draft> = {};
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
      for (const { id } of prompts) {
        const draft = saved?.[id];
        if (typeof draft?.notes === 'string' && Array.isArray(draft.reviewed)) {
          restored[id] = {
            notes: draft.notes.slice(0, 6000),
            reviewed: checklist.flatMap((_, index) => draft.reviewed.includes(index) ? [index] : []),
          };
        }
      }
    } catch {
      setMessage('Saved practice notes could not be read.');
    }
    setDrafts(restored);
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!drafts) return;
    const data = new FormData(event.currentTarget);
    const next = {
      ...drafts,
      [prompt.id]: {
        notes: String(data.get('practice-notes') ?? '').trim(),
        reviewed: checklist.flatMap((_, index) => data.has(`review-${index}`) ? [index] : []),
      },
    };
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setDrafts(next);
      setDirty(false);
      setMessage('Practice notes saved in this browser.');
    } catch {
      setMessage('Practice notes could not be saved.');
    }
  }

  const draft = drafts?.[prompt.id];
  const [dirty, setDirty] = useState(false);

  return (
    <section aria-labelledby="interview-practice">
      <h2 id="interview-practice">Practice an interview answer</h2>
      <p>Save notes and a self-review for each prompt in this browser. Save before switching topics.</p>
      <label htmlFor="practice-topic">Topic</label>{' '}
      <select id="practice-topic" value={selected} onChange={(event) => {
        if (dirty && !window.confirm('Discard unsaved changes to this answer?')) return;
        setDirty(false);
        setSelected(event.currentTarget.value);
        setMessage('');
      }}>
        {prompts.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
      </select>
      <h3>{prompt.title}</h3>
      <p>{prompt.question}</p>
      {drafts && (
        <form key={prompt.id} onChange={() => setDirty(true)} onSubmit={save}>
          <p>
            <label htmlFor="practice-notes">Answer notes</label><br />
            <textarea id="practice-notes" name="practice-notes" rows={6} maxLength={6000} defaultValue={draft?.notes} />
          </p>
          <fieldset>
            <legend>Self-review</legend>
            {checklist.map((item, index) => (
              <p key={item}><label>
                <input type="checkbox" name={`review-${index}`} defaultChecked={draft?.reviewed.includes(index)} />{' '}
                {item}
              </label></p>
            ))}
          </fieldset>
          <p><button type="submit">Save practice</button></p>
        </form>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
