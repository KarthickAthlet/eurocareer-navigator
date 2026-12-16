import type { Metadata } from 'next';
import GuideChecklist, { MoreGuides } from '../guides/guide-checklist';

export const metadata: Metadata = { title: "Prepare an application | EuroCareer Navigator" };

export default function Page() {
  return (
    <main>
      <h1>{"Prepare an application"}</h1>
      <p>{"Gather what you need before submitting to an employer."}</p>
      <GuideChecklist id="application" steps={[
        { text: 'Save the original job listing and closing date.', links: [{ href: '/application-tracker#add-application', label: 'Save it in the tracker' }] },
        { text: 'Tailor your résumé and note any documents the employer requests.', links: [{ href: '/resume', label: 'Open résumé drafts' }, { href: '/document-readiness', label: 'Track documents' }] },
        { text: 'Record when you applied and when you want to follow up.', links: [{ href: '/application-tracker', label: 'Set a follow-up date' }] },
      ]} />
      <MoreGuides current="/application-checklist" />
    </main>
  );
}
