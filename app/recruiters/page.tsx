import type { Metadata } from 'next';
import RecruiterContacts from './contacts';

export const metadata: Metadata = { title: 'Recruiter contacts | EuroCareer Navigator' };

export default function RecruitersPage() {
  return (
    <main>
      <h1>Recruiter contacts</h1>
      <p>Keep contact details, conversation notes, and follow-up dates in this browser.</p>
      <RecruiterContacts />
    </main>
  );
}
