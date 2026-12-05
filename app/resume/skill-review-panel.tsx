'use client';

import { useRouter } from 'next/navigation';
import { normalizeSkillDraft, skillDraftKey } from '../skill-roadmap/skill-draft';
import { useState, type FormEvent } from 'react';
import type { ResumeDraft } from './storage';
import { reviewResumeSkills } from './skill-review';

export default function SkillReviewPanel({ drafts }: { drafts: ResumeDraft[] }) {
  const router = useRouter();
  const [transferError, setTransferError] = useState(false);
  const [review, setReview] = useState<ReturnType<typeof reviewResumeSkills> | null>(null);

  function compare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTransferError(false);
    const data = new FormData(event.currentTarget);
    const draft = drafts.find((item) => item.id === data.get('draft'));
    if (draft) setReview(reviewResumeSkills(draft.text, String(data.get('skills') ?? '')));
  }

  function planPractice(skill: string) {
    try {
      sessionStorage.setItem(skillDraftKey, normalizeSkillDraft(skill));
      router.push('/skill-roadmap');
    } catch {
      setTransferError(true);
    }
  }

  if (!drafts.length) return null;
  return (
    <section aria-labelledby="skill-review">
      <h2 id="skill-review">Check a draft against job requirements</h2>
      <p>Enter skills from a job posting to see which terms appear in the draft. A mention is only a text match.</p>
      <form onSubmit={compare} onChange={() => setReview(null)}>
        <p><label htmlFor="review-draft">Saved draft</label>{' '}
          <select id="review-draft" name="draft">
            {drafts.map((draft) => <option value={draft.id} key={draft.id}>{draft.title}</option>)}
          </select></p>
        <p><label htmlFor="review-skills">Skills, separated by commas or lines</label><br />
          <textarea id="review-skills" name="skills" maxLength={1500} rows={4} required /></p>
        <button type="submit">Check skills</button>
      </form>
      {transferError && <p role="alert">Could not pass the skill to your roadmap. You can add it there manually.</p>}
      {review && <div aria-live="polite">
        {review.length ? <ul>{review.map(({ skill, mentioned }) => (
          <li key={skill}>
            {skill} · {mentioned ? 'Mentioned' : 'Not found'}{' '}
            {!mentioned && <button type="button" aria-label={`Plan practice: ${skill}`} onClick={() => planPractice(skill)}>Plan practice</button>}
          </li>
        ))}</ul> : <p>Enter at least one skill to compare.</p>}
      </div>}
    </section>
  );
}
