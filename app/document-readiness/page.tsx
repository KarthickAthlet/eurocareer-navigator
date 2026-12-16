import type { Metadata } from 'next';
import Link from 'next/link';
import DocumentChecklist from './checklist';

export const metadata: Metadata = { title: 'Documents | EuroCareer Navigator' };

export default function DocumentReadiness() {
  return (
    <main>
      <h1>Documents</h1>
      <p>Track item names, readiness, and expiry dates in this browser. Keep actual documents and identity numbers out of the checklist.</p>
      <DocumentChecklist />
      <p><Link href="/work-permits">Check official work permit resources</Link></p>
    </main>
  );
}
