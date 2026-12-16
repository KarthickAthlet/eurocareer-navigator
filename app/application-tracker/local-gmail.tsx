'use client';

import { useEffect, useRef, useState } from 'react';
import { gmailThreadId, type ThreadSummary } from '../../lib/google/recruiter-reply';
import { formatDay } from '../../lib/dates/friendly';

const checkInterval = 300_000;
export const gmailThreadKey = (id: string) => `eurocareer.gmail-thread.${id}`;

export default function LocalGmail({ id, label, onReply }: { id: string; label: string; onReply: (at: string) => Promise<void> | void }) {
  const key = gmailThreadKey(id);
  const [thread, setThread] = useState('');
  const [linked, setLinked] = useState('');
  const [recent, setRecent] = useState<ThreadSummary[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const callback = useRef(onReply);
  useEffect(() => { callback.current = onReply; }, [onReply]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(key) ?? '';
      setThread(stored);
      setLinked(stored);
    } catch {}
  }, [key]);

  useEffect(() => {
    if (!linked) return;
    let active = true;
    let checking = false;
    async function check() {
      if (checking || document.visibilityState !== 'visible') return;
      checking = true;
      try {
        const response = await fetch('/api/local-gmail', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ thread: linked }),
        });
        const result = await response.json();
        if (!active) return;
        if (!response.ok) { setMessage(result.error ?? 'Gmail check failed.'); return; }
        if (typeof result.replyAt === 'string') {
          await callback.current(result.replyAt);
          if (active) setMessage('Gmail reply checked.');
        } else setMessage('No reply found after a sent message.');
      } catch {
        if (active) setMessage('Could not check Gmail.');
      } finally {
        checking = false;
      }
    }
    // Spread checks out so many linked applications do not all call Gmail at the same moment.
    const start = window.setTimeout(() => void check(), Math.floor(Math.random() * 5000));
    const interval = window.setInterval(() => void check(), checkInterval);
    return () => { active = false; window.clearTimeout(start); window.clearInterval(interval); };
  }, [linked]);

  function link(value: string) {
    const parsed = gmailThreadId(value);
    if (!parsed) {
      setMessage('Choose a thread from the list, or paste a Gmail API thread ID or an older Gmail link ending in one.');
      return;
    }
    try {
      localStorage.setItem(key, parsed);
      setThread(parsed);
      setLinked(parsed);
      setRecent(null);
      setMessage('Thread linked.');
    } catch { setMessage('Could not save the thread link.'); }
  }

  async function loadRecent() {
    setLoading(true);
    setMessage('');
    try {
      const response = await fetch('/api/local-gmail', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recent: true }),
      });
      const result = await response.json();
      if (!response.ok) setMessage(result.error ?? 'Recent threads could not be loaded.');
      else setRecent(Array.isArray(result.threads) ? result.threads : []);
    } catch {
      setMessage('Recent threads could not be loaded.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p>{linked ? `Gmail thread linked for ${label}.` : `Link a Gmail thread for ${label} to record replies automatically.`}</p>
      <button type="button" disabled={loading} onClick={() => void loadRecent()}>{loading ? 'Loading recent threads…' : 'Choose from recent Gmail threads'}</button>
      {recent && (recent.length ? <ul>
        {recent.map((item) => (
          <li key={item.id}>
            <button type="button" aria-label={`Link thread ${item.subject}`} onClick={() => link(item.id)}>Link</button>{' '}
            <strong>{item.subject}</strong>{item.from && <> · {item.from}</>}
            {item.at && <> · <time dateTime={item.at}>{formatDay(item.at)}</time></>}
          </li>
        ))}
      </ul> : <p>No recent threads were found.</p>)}
      <p><label>Or paste a thread ID or Gmail link{' '}
        <input value={thread} maxLength={300} onChange={(event) => setThread(event.target.value)} />
      </label>{' '}
      <button type="button" disabled={!thread.trim() || thread.trim() === linked} onClick={() => link(thread)}>Link thread</button>{' '}
      {linked && <button type="button" onClick={() => {
        try { localStorage.removeItem(key); setLinked(''); setThread(''); setMessage('Thread unlinked.'); }
        catch { setMessage('Could not unlink the thread.'); }
      }}>Unlink thread</button>}</p>
      <p role="status">{message}</p>
    </div>
  );
}
