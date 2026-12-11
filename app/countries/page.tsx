import Link from 'next/link';
import type { Metadata } from 'next';
import CityExplorer from './explorer';

export const metadata: Metadata = { title: "Explore destinations | EuroCareer Navigator" };

export default function Page() {
  return (
    <main className="destination-links">
      <Link href="/">EuroCareer Navigator</Link>
      <h1>{"Explore destinations"}</h1>
      <p>Find city services and local job searches for six destinations. Your shortlist stays in this browser.</p>
      <p><Link href="/work-permits">Research official work permit routes</Link></p>
      <CityExplorer />
    </main>
  );
}
