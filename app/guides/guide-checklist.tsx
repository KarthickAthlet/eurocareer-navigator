'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import './guides.css';

export type GuideStep = { text: string; links?: { href: string; label: string }[] };

const storageKey = 'eurocareer.guide-progress';

function readProgress(): Record<string, number[]> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return {};
    return Object.fromEntries(Object.entries(saved).filter(([, value]) =>
      Array.isArray(value) && value.every((index) => Number.isInteger(index) && index >= 0 && index < 50)));
  } catch {
    return {};
  }
}

// A guide's steps can be ticked off; progress is kept in this browser per guide.
export default function GuideChecklist({ id, steps, copyable = false }: { id: string; steps: GuideStep[]; copyable?: boolean }) {
  const [done, setDone] = useState<number[] | null>(null);
  const [copied, setCopied] = useState('');

  useEffect(() => { setDone(readProgress()[id] ?? []); }, [id]);

  function toggle(index: number) {
    const next = done?.includes(index) ? done.filter((item) => item !== index) : [...(done ?? []), index].sort();
    setDone(next);
    try { localStorage.setItem(storageKey, JSON.stringify({ ...readProgress(), [id]: next })); } catch {}
  }

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(`${label} copied.`);
    } catch {
      setCopied('Copying is not available here. Select the text to copy it.');
    }
  }

  const count = done?.length ?? 0;
  return (
    <section className="guide-checklist" aria-labelledby={`${id}-steps`}>
      <div className="guide-progress">
        <h2 id={`${id}-steps`}>Your checklist</h2>
        <span>{done === null ? 'Checking progress…' : `${count} of ${steps.length} done`}</span>
        <span className="guide-bar" aria-hidden="true"><span style={{ width: `${(count / steps.length) * 100}%` }} /></span>
      </div>
      <ol>
        {steps.map(({ text, links }, index) => (
          <li key={text} data-done={done?.includes(index) || undefined}>
            <label>
              <input type="checkbox" checked={done?.includes(index) ?? false} disabled={done === null} onChange={() => toggle(index)} />
              <span>{text}</span>
            </label>
            {(links?.length || copyable) && (
              <p className="guide-step-actions">
                {copyable && <button type="button" onClick={() => void copy(text, 'Question')}>Copy question</button>}
                {links?.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
              </p>
            )}
          </li>
        ))}
      </ol>
      {copyable && (
        <p className="guide-step-actions">
          <button type="button" onClick={() => void copy(steps.map(({ text }) => `- ${text}`).join('\n'), 'All questions')}>Copy all questions</button>
        </p>
      )}
      <p role="status" className="guide-copied">{copied}</p>
    </section>
  );
}

const guides = [
  { href: '/sponsorship-guide', title: 'Read sponsorship signals', summary: 'Judge whether a listing is worth pursuing for a work permit.' },
  { href: '/application-checklist', title: 'Prepare an application', summary: 'Gather the listing, résumé and dates before you apply.' },
  { href: '/recruiter-questions', title: 'Plan your recruiter questions', summary: 'Clarify location, stages and relocation early.' },
];

export function MoreGuides({ current }: { current: string }) {
  return (
    <nav className="more-guides" aria-label="More career guides">
      <h2>More career guides</h2>
      <ul>
        {guides.filter(({ href }) => href !== current).map(({ href, title, summary }) => (
          <li key={href}><Link href={href}><strong>{title}</strong><span>{summary}</span></Link></li>
        ))}
      </ul>
    </nav>
  );
}
