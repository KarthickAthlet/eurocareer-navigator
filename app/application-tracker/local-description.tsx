'use client';

import { useEffect, useState } from 'react';

export const descriptionKey = (id: string) => `eurocareer.job-description.${id}`;

export default function LocalDescription({ id }: { id: string }) {
  const [description, setDescription] = useState('');
  useEffect(() => {
    try { setDescription(localStorage.getItem(descriptionKey(id)) ?? ''); } catch {}
  }, [id]);
  if (!description) return null;
  return <details>
    <summary>Captured job description (this browser)</summary>
    <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{description}</p>
  </details>;
}
