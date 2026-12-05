import Link from 'next/link';
import type { Metadata } from 'next';
import MoveDate from "./move-date";
import RelocationPlanner from './planner';

export const metadata: Metadata = { title: "Plan a relocation | EuroCareer Navigator" };

export default function Page() {
  return (
    <main>
      <Link href="/">EuroCareer Navigator</Link>
      <h1>{"Plan a relocation"}</h1>
      <p>{"Organize the practical steps around a possible move."}</p>
      <MoveDate />
      <RelocationPlanner />
      <p><Link href="/relocation-budget">Estimate monthly and moving costs</Link></p>
    </main>
  );
}
