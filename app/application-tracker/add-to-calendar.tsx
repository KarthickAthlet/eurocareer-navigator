'use client';

import { useState } from 'react';

export default function AddToCalendar({ id, role, employer, date }: { id: string; role: string; employer: string; date: string }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  async function add() {
    setPending(true);
    setMessage('');
    try {
      const response = await fetch('/api/local-calendar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, role, employer, date }),
      });
      const result = await response.json();
      setMessage(response.ok ? result.alreadyAdded ? 'This interview is already on Calendar.' : 'Interview added to Google Calendar.' : result.error ?? 'Could not add the interview.');
    } catch {
      setMessage('Could not add the interview.');
    } finally {
      setPending(false);
    }
  }
  return <p><button type="button" disabled={pending} onClick={() => void add()}>Add all-day interview to Google Calendar</button>{' '}<span role="status">{message}</span></p>;
}
