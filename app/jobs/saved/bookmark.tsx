'use client';

import { useActionState } from 'react';
import { changeSavedJob } from './actions';

export default function Bookmark({ sourceId, title, saved }: {
  sourceId: string;
  title: string;
  saved: boolean;
}) {
  const [result, action, pending] = useActionState(async (previous: Awaited<ReturnType<typeof changeSavedJob>>): ReturnType<typeof changeSavedJob> => {
    const updated = await changeSavedJob(sourceId, !(previous.saved ?? saved));
    return { ...previous, error: undefined, ...updated };
  }, {});
  const isSaved = result.saved ?? saved;
  const label = isSaved ? 'Remove bookmark' : 'Save job';

  return (
    <form action={action}>
      <button type="submit" disabled={pending} aria-label={`${label}: ${title}`}>
        {pending ? 'Updating…' : label}
      </button>
      {result.error && <p role="alert">{result.error}</p>}
    </form>
  );
}
