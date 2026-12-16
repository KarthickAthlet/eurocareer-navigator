import type { Metadata } from 'next';
import Link from 'next/link';
import GuideChecklist, { MoreGuides } from '../guides/guide-checklist';

export const metadata: Metadata = { title: "Plan your recruiter questions | EuroCareer Navigator" };

export default function Page() {
  return (
    <main>
      <h1>{"Plan your recruiter questions"}</h1>
      <p>{"Use these questions to clarify practical details early. Copy them into an email or your call notes, and tick each one once it is answered."}</p>
      <GuideChecklist id="recruiter-questions" copyable steps={[
        { text: 'Where is the team based and what is the expected working arrangement?' },
        { text: 'What are the interview stages and approximate timeline?' },
        { text: 'Who can confirm the relocation and work authorization process?' },
      ]} />
      <p><Link href="/recruiters">Save the recruiter’s details and answers in Recruiter contacts</Link></p>
      <MoreGuides current="/recruiter-questions" />
    </main>
  );
}
