'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { indexedDescriptions, readDescription, saveDescription } from '../application-tracker/description-store';
import { loadWorkspaceFromAccount, saveWorkspaceToAccount } from './actions';
import { browserStore, exportWorkspace, inspectWorkspace, maxBackupBytes, restoreWorkspace, type RestoreMode } from './workspace-backup';

type Preview = ReturnType<typeof inspectWorkspace> & { source: string };

async function currentWorkspace() {
  const descriptions = Object.fromEntries(await indexedDescriptions.entries().catch(() => []));
  return exportWorkspace(browserStore(localStorage), descriptions);
}

async function restoreDescriptions(descriptions: Record<string, string>, mode: RestoreMode) {
  let restored = 0;
  for (const [id, text] of Object.entries(descriptions)) {
    const current = await readDescription(id).catch(() => '');
    if (current && (mode === 'empty' || current === text)) continue;
    await saveDescription(id, text);
    restored++;
  }
  return restored;
}

export default function BackupControls({ account }: { account: boolean }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [mode, setMode] = useState<RestoreMode>('empty');
  const [pending, setPending] = useState(false);
  const importRevision = useRef(0);
  const [message, setMessage] = useState('');

  async function download() {
    try {
      const backup = await currentWorkspace();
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
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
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
      if (revision === importRevision.current) setPreview({ ...inspected, source: 'the backup file' });
    } catch {
      if (revision === importRevision.current) setMessage('Choose a valid EuroCareer browser workspace backup of 10 MB or less.');
    }
  }

  async function saveToAccount() {
    setPending(true);
    setMessage('');
    try {
      const result = await saveWorkspaceToAccount(JSON.stringify(await currentWorkspace()));
      setMessage('error' in result ? result.error : 'This browser workspace is saved to your account.');
    } catch {
      setMessage('Your workspace could not be saved. Please try again.');
    } finally {
      setPending(false);
    }
  }

  async function previewAccount() {
    setPending(true);
    setMessage('');
    setPreview(null);
    try {
      const result = await loadWorkspaceFromAccount();
      if ('error' in result) setMessage(result.error);
      else setPreview({ ...inspectWorkspace(result.backup), source: `your account (saved ${new Date(result.savedAt).toLocaleString()})` });
    } catch {
      setMessage('Your account workspace could not be loaded.');
    } finally {
      setPending(false);
    }
  }

  async function restore(current: Preview) {
    if (mode === 'replace' && !window.confirm('Replace data in this browser with the backup? Applications are merged, but other tools that have data here will be overwritten.')) return;
    setPending(true);
    try {
      const { restored, existing, failed } = restoreWorkspace(localStorage, current.items, mode);
      const descriptions = await restoreDescriptions(current.descriptions, mode).catch(() => 0);
      setPreview(null);
      setMessage(`Restored ${restored} ${restored === 1 ? 'item' : 'items'} and ${descriptions} job ${descriptions === 1 ? 'description' : 'descriptions'}. Kept existing data for ${existing}. Could not save ${failed}.`);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <p><button type="button" disabled={pending} onClick={() => void download()}>Download browser workspace</button></p>
      {account && <p>
        <button type="button" disabled={pending} onClick={() => void saveToAccount()}>Save this workspace to my account</button>{' '}
        <button type="button" disabled={pending} onClick={() => void previewAccount()}>Restore from my account</button>
      </p>}
      <p><label htmlFor="workspace-file">Preview a workspace backup</label>{' '}
        <input id="workspace-file" type="file" accept=".json,application/json" disabled={pending} onChange={readFile} /></p>
      {preview && <section aria-label="Backup preview">
        <p>From {preview.source}:</p>
        {preview.items.length ? <ul>{preview.items.map(({ key, label }) => <li key={key}>{label}</li>)}</ul> : <p>No recognised tools can be restored.</p>}
        {Object.keys(preview.descriptions).length > 0 && <p>{Object.keys(preview.descriptions).length === 1 ? '1 captured job description' : `${Object.keys(preview.descriptions).length} captured job descriptions`}</p>}
        {preview.skipped > 0 && <p>Skipped {preview.skipped} unrecognised or unreadable entries.</p>}
        <fieldset>
          <legend>How to restore</legend>
          <p><label><input type="radio" name="restore-mode" checked={mode === 'empty'} onChange={() => setMode('empty')} /> Only fill tools that are empty in this browser</label></p>
          <p><label><input type="radio" name="restore-mode" checked={mode === 'replace'} onChange={() => setMode('replace')} /> Replace data in this browser with the backup</label></p>
          <p>Job applications are always merged: records from the backup are added and existing ones are kept.</p>
        </fieldset>
        <button type="button" disabled={pending || (!preview.items.length && !Object.keys(preview.descriptions).length)} onClick={() => void restore(preview)}>Restore</button>{' '}
        <button type="button" onClick={() => setPreview(null)}>Cancel</button>
      </section>}
      {message && <p role="status">{message}</p>}
    </>
  );
}
