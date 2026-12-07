'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { exportWorkspace, inspectWorkspace, maxBackupBytes, restoreWorkspace } from './workspace-backup';

export default function BackupControls() {
  const [preview, setPreview] = useState<ReturnType<typeof inspectWorkspace> | null>(null);
  const importRevision = useRef(0);
  const [message, setMessage] = useState('');

  function download() {
    try {
      const backup = exportWorkspace(localStorage);
      if (!Object.keys(backup.entries).length) {
        setMessage('There is no workspace data saved in this browser yet.');
        return;
      }
      const file = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      if (file.size > maxBackupBytes) {
        setMessage('This workspace is larger than the 10 MB backup limit.');
        return;
      }
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'eurocareer-browser-workspace.json';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('Workspace backup downloaded.');
    } catch {
      setMessage('Browser storage could not be read.');
    }
  }

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const revision = ++importRevision.current;
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    setPreview(null);
    setMessage('');
    if (!file) return;
    try {
      if (file.size > maxBackupBytes) throw new Error('Backup too large');
      const inspected = inspectWorkspace(await file.text());
      if (revision === importRevision.current) setPreview(inspected);
    } catch {
      if (revision === importRevision.current) setMessage('Choose a valid EuroCareer browser workspace backup of 10 MB or less.');
    }
  }

  return (
    <>
      <button type="button" onClick={download}>Download browser workspace</button>
      <p><label htmlFor="workspace-file">Preview a workspace backup</label>{' '}
        <input id="workspace-file" type="file" accept=".json,application/json" onChange={readFile} /></p>
      {preview && <section aria-label="Backup preview">
        {preview.items.length ? <ul>{preview.items.map(({ key, label }) => <li key={key}>{label}</li>)}</ul> : <p>No recognised tools can be restored.</p>}
        {preview.skipped > 0 && <p>Skipped {preview.skipped} unrecognised or unreadable entries.</p>}
        <button type="button" disabled={!preview.items.length} onClick={() => {
          const { restored, existing, failed } = restoreWorkspace(localStorage, preview.items);
          setPreview(null);
          setMessage(`Restored ${restored}. Already had browser data for ${existing}. Could not save ${failed}.`);
        }}>Restore into empty tools</button>{' '}
        <button type="button" onClick={() => setPreview(null)}>Cancel</button>
      </section>}
      {message && <p role="status">{message}</p>}
    </>
  );
}
