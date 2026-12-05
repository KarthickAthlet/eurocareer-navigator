'use client';

import { useState } from 'react';
import { captureBookmarklet } from '../application-tracker/capture';

export default function QuickCaptureBookmark() {
  const [code, setCode] = useState('');

  return (
    <details>
      <summary>Save jobs with a browser bookmark</summary>
      <p>Create a bookmark named Save to EuroCareer. Set its URL to the code below, then use the bookmark on a job posting while you’re signed in.</p>
      <button type="button" onClick={() => setCode(captureBookmarklet(window.location.origin))}>Show bookmark code</button>
      {code && (
        <p>
          <label htmlFor="bookmark-code">Bookmark URL</label>{' '}
          <textarea id="bookmark-code" readOnly value={code} onFocus={(event) => event.currentTarget.select()} />
        </p>
      )}
    </details>
  );
}
