import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Work permit research | EuroCareer Navigator' };

const destinations = [
  {
    id: 'germany', name: 'Germany', authority: 'Make it in Germany',
    links: [
      ['EU Blue Card', 'https://www.make-it-in-germany.com/en/visa-recognition/visa-types/eu-blue-card'],
      ['Work visa for qualified professionals', 'https://www.make-it-in-germany.com/en/visa-recognition/visa-types/qualified-professionals'],
    ],
  },
  {
    id: 'netherlands', name: 'Netherlands', authority: 'Immigration and Naturalisation Service (IND)',
    links: [
      ['Highly skilled migrant residence permit', 'https://ind.nl/en/residence-permits/work/highly-skilled-migrant'],
      ['European Blue Card', 'https://ind.nl/en/residence-permits/work/european-blue-card-residence-permit'],
    ],
  },
  {
    id: 'ireland', name: 'Ireland', authority: 'Department of Enterprise, Tourism and Employment',
    links: [
      ['Employment permit types', 'https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/permit-types.html'],
      ['Critical Skills Occupations List', 'https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/employment-permit-eligibility/highly-skilled-eligible-occupations-list/critical%20skills%20occupations%20list.html'],
    ],
  },
];

export default function WorkPermitsPage() {
  return (
    <main className="destination-links">
      <h1>Work permit research</h1>
      <p>Pick a destination and check the current requirements with its official authority before making plans.</p>
      <nav aria-label="Work permit destinations">
        <ul>{destinations.map(({ id, name }) => <li key={id}><a href={`#${id}`}>{name}</a></li>)}</ul>
      </nav>
      {destinations.map(({ id, name, authority, links }) => (
        <section id={id} key={id} aria-labelledby={`${id}-heading`}>
          <h2 id={`${id}-heading`}>{name}</h2>
          <p>{authority}</p>
          <ul>{links.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
        </section>
      ))}
      <h2>Questions to confirm</h2>
      <ul>
        <li>Who files the application and which steps does the employer handle?</li>
        <li>What evidence is required for this offer, and when should you gather it?</li>
        <li>What should you confirm before agreeing to a start date?</li>
      </ul>
      <p>Official sources reviewed <time dateTime="2026-12-05">5 December 2026</time>.</p>
      <p><Link href="/document-readiness">Track document readiness</Link></p>
      <p><Link href="/sponsorship-guide">Read sponsorship signals</Link></p>
    </main>
  );
}
