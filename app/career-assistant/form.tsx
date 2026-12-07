'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { careerTasks, isCareerTask, type CareerTaskId } from '../../lib/ai/career-tasks';
import { resumeHandoffKey } from '../resume/storage';
import { maxResumeLength } from '../resume/text-file';
import { maxPracticeLength, normalizeSkillDraft, practiceDraftKey, skillDraftKey } from '../skill-roadmap/skill-draft';
import type { CareerOutput } from '../../lib/ai/local-provider';

export default function CareerForm({ localEnabled = true, hostedEnabled = false }: { localEnabled?: boolean; hostedEnabled?: boolean } = {}) {
  const [provider, setProvider] = useState<'ollama' | 'gemini'>(localEnabled ? 'ollama' : 'gemini');
  const router = useRouter();
  const [task, setTask] = useState<CareerTaskId>('fit');
  const [pending, setPending] = useState(false);
  const [rows, setRows] = useState<CareerOutput>([]);
  const [error, setError] = useState('');
  const [draftText, setDraftText] = useState('');
  const [selected, setSelected] = useState<number[]>([]);
  const config = careerTasks[task];
  const selectedSuggestions = rows.filter((row, index) => row.contextExcerpt && selected.includes(index))
    .map(({ heading, detail }) => heading + '\n' + detail).join('\n\n');

  function openPracticeDraft(heading: string, detail: string) {
    try {
      sessionStorage.setItem(practiceDraftKey, detail.trim().slice(0, maxPracticeLength));
      sessionStorage.setItem(skillDraftKey, normalizeSkillDraft(heading));
      router.push('/skill-roadmap');
    } catch {
      setError('The practice task could not be transferred. Copy it to the roadmap instead.');
    }
  }

  function openResumeDraft() {
    if (selectedSuggestions.length > maxResumeLength) {
      setError('Select fewer suggestions to fit in the résumé editor.');
      return;
    }
    try {
      sessionStorage.setItem(resumeHandoffKey, selectedSuggestions);
      router.push('/resume');
    } catch {
      setError('The suggestions could not be transferred. Copy them to the résumé editor instead.');
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setRows([]);
    setSelected([]);
    setDraftText('');
    setError('');
    try {
      const response = await fetch('/api/career-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, allowHosted: data.get('allow-hosted') === 'on', task, posting: data.get('posting'), context: data.get('context') }),
        signal: AbortSignal.timeout(65000),
      });
      const result = await response.json().catch(() => null);
      if (!result || typeof result !== 'object') throw new Error('The assistant returned an unreadable response. Please try again.');
      if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'The assistant is unavailable.');
      if (!Array.isArray(result.rows)) throw new Error('The assistant returned no usable results.');
      setRows(result.rows);
      if (task === 'draft') {
        setDraftText((result.rows as CareerOutput).map(({ heading, detail }) => heading + '\n\n' + detail).join('\n\n'));
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The local assistant is unavailable.');
    } finally {
      setPending(false);
      const consent = form.elements.namedItem('allow-hosted');
      if (consent instanceof HTMLInputElement) consent.checked = false;
    }
  }

  return (
    <section aria-labelledby="career-task">
      <h2 id="career-task">Work on a posting</h2>
      <p>{provider === 'gemini'
        ? 'Gemini receives the job description and context you enter below. Google processes the request and usage may incur charges.'
        : 'Ollama receives these fields on this computer. Review the results before using them.'}</p>
      <form onSubmit={submit}>
        <fieldset disabled={pending}>
          <p><label htmlFor="career-provider">AI provider</label>{' '}
            <select id="career-provider" value={provider} onChange={(event) => setProvider(event.target.value === 'gemini' ? 'gemini' : 'ollama')}>
              {localEnabled && <option value="ollama">Ollama on this computer</option>}
              {hostedEnabled && <option value="gemini">Google Gemini</option>}
            </select></p>
          <p><label htmlFor="career-task-choice">Task</label>{' '}
            <select id="career-task-choice" value={task} onChange={(event) => {
              if (isCareerTask(event.target.value)) {
                setTask(event.target.value);
                setRows([]);
                setError('');
              }
            }}>
              {Object.entries(careerTasks).map(([value, { title }]) => <option key={value} value={value}>{title}</option>)}
            </select></p>
          <p><label htmlFor="career-posting">Job description</label>{' '}
            <textarea style={{ display: 'block', width: '100%', resize: 'vertical' }} id="career-posting" name="posting" required maxLength={8000} rows={8} /></p>
          <p><label htmlFor="career-context">{config.contextLabel}</label>{' '}
            <textarea style={{ display: 'block', width: '100%', resize: 'vertical' }} id="career-context" name="context" required={config.requiresContext} maxLength={5000} rows={6} /></p>
          {provider === 'gemini' && <p><label><input type="checkbox" name="allow-hosted" required /> I agree to send these two fields to Google Gemini for this request.</label></p>}
          <button type="submit">{provider === 'gemini' ? 'Send to Gemini' : 'Run local assistant'}</button>
        </fieldset>
      </form>
      {pending && <p role="status">The assistant is working…</p>}
      {error && <p role="alert">{error}</p>}
      {rows.length > 0 && (
        <section aria-label="Assistant results">
          <h2>Review the result</h2>
          {task === 'draft' && (
            <p><label htmlFor="application-message-draft">Editable application message</label>{' '}
              <textarea id="application-message-draft" rows={12} value={draftText} onChange={(event) => setDraftText(event.target.value)} /></p>
          )}
          {task !== 'draft' && rows.map(({ heading, detail, postingExcerpt, contextExcerpt }, index) => (
            <article key={index}>
              <h3>{heading}</h3>
              <p style={{ whiteSpace: 'pre-wrap' }}>{detail}</p>
              {postingExcerpt && <p>Posting excerpt: <q>{postingExcerpt}</q></p>}
              {contextExcerpt && <p>Your evidence: <q>{contextExcerpt}</q></p>}
              {task === 'fit' && postingExcerpt && !contextExcerpt && (
                <button type="button" onClick={() => openPracticeDraft(heading, detail)}>Draft a practice task</button>
              )}
              {task === 'resume' && contextExcerpt && (
                <label><input type="checkbox" checked={selected.includes(index)} onChange={(event) =>
                  setSelected((prior) => event.target.checked ? [...prior, index] : prior.filter((i) => i !== index))
                } /> Keep this suggestion</label>
              )}
            </article>
          ))}
          {(task === 'questions' || task === 'feedback') && (
            <p><label htmlFor="interview-practice-notes">Practice notes to copy into the application tracker</label>{' '}
              <textarea id="interview-practice-notes" readOnly rows={8}
                value={rows.map(({ heading, detail }) => heading + '\n' + detail).join('\n\n')} />{' '}
              <button type="button" onClick={() => {
                try {
                  const notes = rows.map(({ heading, detail }) => heading + '\n' + detail).join('\n\n');
                  if (notes.length > 4000) {
                    setError('These notes are longer than 4,000 characters. Copy the portions you want to keep instead.');
                    return;
                  }
                  sessionStorage.setItem('eurocareer.interview-note-draft', notes);
                  router.push('/application-tracker');
                } catch {
                  setError('The notes could not be handed off. Copy the text to your application instead.');
                }
              }}>Add to a tracked application</button></p>
          )}
          {task === 'resume' && selectedSuggestions && (
            <p>
              <label htmlFor="selected-resume-edits">Selected suggestions for your résumé editor</label>{' '}
              <textarea id="selected-resume-edits" readOnly rows={6}
                value={selectedSuggestions} />{' '}
              <button type="button" onClick={openResumeDraft}>Review in a new résumé draft</button>
            </p>
          )}
        </section>
      )}
    </section>
  );
}
