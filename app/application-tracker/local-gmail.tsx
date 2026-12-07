'use client';

import { useEffect, useRef, useState } from 'react';

export default function LocalGmail({ id, label, onReply }: { id: string; label: string; onReply: (at: string) => void }) {
  const key = `eurocareer.gmail-thread.${id}`;
  const [thread, setThread] = useState('');
  const [linked, setLinked] = useState('');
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
          callback.current(result.replyAt);
          setMessage('Gmail reply checked.');
        } else setMessage('No reply found after a sent message.');
      } catch {
        if (active) setMessage('Could not check Gmail.');
      } finally {
        checking = false;
      }
    }
    void check();
    const interval = window.setInterval(() => void check(), 300_000);
    return () => { active = false; window.clearInterval(interval); };
  }, [linked]);

  return (
    <div>
      <label>Gmail API thread ID for {label}{' '}
        <input value={thread} maxLength={32} onChange={(event) => setThread(event.target.value)} />
      </label>{' '}
      <button type="button" disabled={!/^[a-f0-9]{8,32}$/i.test(thread.trim()) || thread.trim() === linked} onClick={() => {
        try {
          localStorage.setItem(key, thread.trim());
          setLinked(thread.trim());
        } catch { setMessage('Could not save the thread link.'); }
      }}>Link thread</button>{' '}
      {linked && <button type="button" onClick={() => {
        try { localStorage.removeItem(key); setLinked(''); setThread(''); setMessage('Thread unlinked.'); }
        catch { setMessage('Could not unlink the thread.'); }
      }}>Unlink thread</button>}
      <p role="status">{message}</p>
    </div>
  );
}
