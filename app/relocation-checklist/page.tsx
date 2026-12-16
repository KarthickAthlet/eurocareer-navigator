import Link from 'next/link';
import type { Metadata } from 'next';
import RelocationPlanner from './planner';
import RelocationTimeline from './timeline';

export const metadata: Metadata = { title: "Relocation plan | EuroCareer Navigator" };

export default function Page() {
  return (
    <main>
      <h1>Relocation plan</h1>
      <p>{"Organize the practical steps around a possible move."}</p>
      <RelocationTimeline />
      <RelocationPlanner />
      <p><Link href="/relocation-budget">Estimate monthly and moving costs</Link></p>
    </main>
  );
}
