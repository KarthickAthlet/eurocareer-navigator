'use client';

import { useState } from 'react';

export default function OfflineSetup() {
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);

  async function prepare() {
    if (!('serviceWorker' in navigator)) {
      setStatus('Offline access requires a supported browser and a secure connection.');
      return;
    }
    setPending(true);
    try {
      const registration = await navigator.serviceWorker.register('/eurocareer-worker.js');
      const worker = registration.installing ?? registration.waiting ?? registration.active;
      if (!worker) throw new Error('Service worker unavailable');
      if (!registration.active) {
        await new Promise<void>((resolve, reject) => {
          const timeout = window.setTimeout(() => {
            worker.removeEventListener('statechange', check);
            reject(new Error('Offline setup timed out'));
          }, 15000);
          function check() {
            if (worker!.state !== 'activated' && worker!.state !== 'redundant') return;
            window.clearTimeout(timeout);
            worker!.removeEventListener('statechange', check);
            if (worker!.state === 'activated') resolve();
            else reject(new Error('Offline setup failed'));
          }
          worker.addEventListener('statechange', check);
          check();
        });
      }
      setStatus('Offline workspace is ready. Applications from your account appear offline after you next open the tracker. Use your browser’s Install or Add to Home Screen option when available.');
    } catch {
      setStatus('Offline setup failed. Try again with an internet connection.');
    } finally {
      setPending(false);
    }
  }

  return <div>
    <button type="button" disabled={pending} onClick={prepare}>{pending ? 'Preparing offline access…' : 'Enable offline workspace'}</button>
    {status && <p role="status">{status}</p>}
  </div>;
}
