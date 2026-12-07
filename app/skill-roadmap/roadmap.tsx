'use client';

import { maxPracticeLength, maxRoadmapSkillLength, normalizeSkillDraft, practiceDraftKey, skillDraftKey } from './skill-draft';
import { useEffect, useState, type FormEvent } from 'react';

type Goal = { id: string; skill: string; action: string; complete: boolean };
const storageKey = 'eurocareer.skill-roadmap';

function isGoal(value: unknown): value is Goal {
  if (typeof value !== 'object' || value === null) return false;
  const goal = value as Partial<Goal>;
  return typeof goal.id === 'string' && typeof goal.skill === 'string' &&
    typeof goal.action === 'string' && typeof goal.complete === 'boolean';
}

export default function SkillRoadmap() {
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [draft, setDraft] = useState('');
  const [practice, setPractice] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      setGoals(Array.isArray(saved) ? saved.filter(isGoal) : []);
    } catch {
      setGoals([]);
      setMessage('Saved practice tasks could not be read.');
    }
  }, []);

  useEffect(() => {
    try {
      const skill = normalizeSkillDraft(sessionStorage.getItem(skillDraftKey));
      if (skill) {
        sessionStorage.removeItem(skillDraftKey);
        setDraft(skill);
        setPractice(sessionStorage.getItem(practiceDraftKey)?.trim().slice(0, maxPracticeLength) ?? '');
        sessionStorage.removeItem(practiceDraftKey);
      }
    } catch {
      // The roadmap can still be used without a transferred draft.
    }
  }, []);

  function save(next: Goal[], confirmation = '') {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setGoals(next);
      setMessage(confirmation);
      return true;
    } catch {
      setMessage('Changes could not be saved in this browser.');
      return false;
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!goals) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const skill = String(data.get('skill') ?? '').trim();
    const action = String(data.get('action') ?? '').trim();
    if (!skill || !action) {
      setMessage('Enter both a skill and a practice task.');
      return;
    }
    if (save([{ id: crypto.randomUUID(), skill, action, complete: false }, ...goals], 'Practice task added.')) {
      setDraft('');
      setPractice('');
      form.reset();
    }
  }

  if (goals === null) return <p>Loading roadmap…</p>;
  return (
    <>
      <form onSubmit={add}>
        <fieldset>
          <legend>Add a practice task</legend>
          <p><label htmlFor="roadmap-skill">Skill</label><br />
            <input id="roadmap-skill" name="skill" required maxLength={maxRoadmapSkillLength} value={draft} onChange={(event) => setDraft(event.currentTarget.value)} />
          </p>
          <p><label htmlFor="roadmap-action">Practice task</label><br />
            <input id="roadmap-action" name="action" required maxLength={maxPracticeLength} value={practice} onChange={(event) => setPractice(event.currentTarget.value)} />
          </p>
          <button type="submit">Add task</button>
        </fieldset>
      </form>
      {message && <p role="status">{message}</p>}
      <h2>Practice progress</h2>
      {goals.length === 0 ? <p>No practice tasks added yet.</p> : (
        <>
          <p role="status">{goals.filter(({ complete }) => complete).length} of {goals.length} tasks complete</p>
          <ul>
            {goals.map((goal) => (
              <li key={goal.id}>
                <label>
                  <input type="checkbox" checked={goal.complete} onChange={(event) => {
                    const complete = event.currentTarget.checked;
                    save(goals.map((item) => item.id === goal.id ? { ...item, complete } : item));
                  }} />{' '}
                  <strong>{goal.skill}</strong> · {goal.action}
                </label>{' '}
                <button type="button" aria-label={`Remove task: ${goal.skill} · ${goal.action}`} onClick={() =>
                  save(goals.filter((item) => item.id !== goal.id), 'Practice task removed.')
                }>Remove</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
