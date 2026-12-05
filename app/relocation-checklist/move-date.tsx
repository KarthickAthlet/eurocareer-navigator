'use client';

import { useEffect, useState } from 'react';

const storageKey = 'eurocareer.relocation-date';

function calendarDay(value: string) {
  return Date.parse(value + 'T00:00:00Z') / 86400000;
}

export default function MoveDate() {
  const [date, setDate] = useState('');
  const [available, setAvailable] = useState(false);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey) ?? '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(stored) && Number.isFinite(calendarDay(stored))) setDate(stored);
    } catch {
      setStorageError(true);
    }
    setAvailable(true);
  }, []);

  const today = new Date();
  const days = calendarDay(date) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000;
  const dayCount = Math.abs(days);
  const dayLabel = dayCount === 1 ? 'day' : 'days';

  return (
    <section aria-labelledby="move-date-heading">
      <h2 id="move-date-heading">Target move date</h2>
      <p>Pick a date to see how much time you have to prepare. The date is saved in this browser.</p>
      <label htmlFor="move-date">Move date</label>{' '}
      <input id="move-date" type="date" value={date} disabled={!available} onChange={(event) => {
        const value = event.currentTarget.value;
        setDate(value);
        try {
          if (value) localStorage.setItem(storageKey, value);
          else localStorage.removeItem(storageKey);
          setStorageError(false);
        } catch {
          setStorageError(true);
        }
      }} />
      {storageError && <p role="alert">The move date could not be saved in this browser.</p>}
      <p role="status">
        {!Number.isFinite(days) ? '' : days > 0 ? `${dayCount} ${dayLabel} until your move` : days < 0 ? `Your target date was ${dayCount} ${dayLabel} ago` : 'Your target move date is today'}
      </p>
    </section>
  );
}
