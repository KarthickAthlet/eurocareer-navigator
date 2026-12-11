import type { Metadata } from 'next';
import { serverAuth } from '../../lib/supabase/server';
import BackupControls from './backup-controls';
import OfflineSetup from '../offline-setup';

export const metadata: Metadata = { title: 'Browser backup | EuroCareer Navigator' };
export const dynamic = 'force-dynamic';

export default async function BrowserBackup() {
  const client = await serverAuth();
  const signedIn = Boolean(client && (await client.auth.getUser()).data.user);
  return (
    <main>
      <h1>Back up this browser workspace</h1>
      <p>Save everything this browser keeps in one file: job applications, captured job descriptions, Gmail thread links, your profile, résumé drafts, practice notes, contacts, searches and checklists. Keep it somewhere private.</p>
      {signedIn && <p>You can also save the workspace to your account and restore it in another browser.</p>}
      <BackupControls account={signedIn} />
      <h2>Offline access</h2>
      <p>Enable offline access to review your saved applications on this device without a connection.</p>
      <OfflineSetup />
    </main>
  );
}
