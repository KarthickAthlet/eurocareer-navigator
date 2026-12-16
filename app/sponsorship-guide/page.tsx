import type { Metadata } from 'next';
import Link from 'next/link';
import GuideChecklist, { MoreGuides } from '../guides/guide-checklist';

export const metadata: Metadata = { title: "Read sponsorship signals | EuroCareer Navigator" };

export default function Page() {
  return (
    <main>
      <h1>{"Read sponsorship signals"}</h1>
      <p>{"Use the employer’s own wording to assess whether a role is worth investigating. Sponsorship signals are signs that an employer may support a work permit."}</p>
      <GuideChecklist id="sponsorship" steps={[
        { text: 'Look for explicit sponsorship or work authorization language.' },
        { text: 'Treat silence as unknown and keep a link to the original posting.', links: [{ href: '/application-tracker#add-application', label: 'Save the posting in the tracker' }] },
        { text: 'Ask the recruiter to confirm whether sponsorship is available for the specific role.', links: [{ href: '/recruiter-questions', label: 'Plan recruiter questions' }] },
      ]} />
      <p><Link href="/work-permits">Research official work permit routes</Link></p>
      <MoreGuides current="/sponsorship-guide" />
    </main>
  );
}
