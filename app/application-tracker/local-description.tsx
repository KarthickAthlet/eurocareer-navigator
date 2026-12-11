'use client';

import { useEffect, useState } from 'react';
import { readDescription } from './description-store';

export default function LocalDescription({ id }: { id: string }) {
  const [description, setDescription] = useState('');
  useEffect(() => {
    let active = true;
    readDescription(id).then((text) => { if (active) setDescription(text); }).catch(() => {});
    return () => { active = false; };
  }, [id]);
  if (!description) return null;
  return <details>
    <summary>Captured job description (this browser)</summary>
    <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{description}</p>
  </details>;
}
