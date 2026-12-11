import type { Metadata } from 'next';
import Link from 'next/link';
import BackupControls from './backup-controls';

export const metadata: Metadata = { title: 'Browser backup | EuroCareer Navigator' };

export default function BrowserBackup() {
  return (
    <main>
      <h1>Back up this browser workspace</h1>
      <p>Save your local profile, résumé drafts, practice notes, contacts, searches and checklists in one file. Keep it somewhere private. Restore adds data only to tools that have no saved data in this browser.</p>
      <p>Export job applications separately from the <Link href="/application-tracker">Application tracker</Link>.</p>
      <BackupControls />
    </main>
  );
}
