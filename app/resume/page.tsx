import type { Metadata } from 'next';
import ResumeDrafts from './drafts';

export const metadata: Metadata = { title: 'Résumé drafts | EuroCareer Navigator' };

export default function ResumePage() {
  return (
    <main>
      <h1>Résumé drafts</h1>
      <p>Paste and edit résumé text for different roles. Drafts are saved in this browser and are visible to anyone using this browser profile.</p>
      <ResumeDrafts />
    </main>
  );
}
