import Link from 'next/link';
import type { Metadata } from 'next';
import OfferComparison from './comparison';
import PermitSalaryCheck from './permit-salary-check';
import TakeHomeComparison from './take-home-comparison';

export const metadata: Metadata = { title: "Review an offer | EuroCareer Navigator" };

export default function Page() {
  return (
    <main>
      <Link href="/">EuroCareer Navigator</Link>
      <h1>{"Review an offer"}</h1>
      <p>{"Compare the terms in writing before deciding."}</p>
      <ul>
        <li>{"Check base pay, variable pay, and when each is paid."}</li>
        <li>{"Clarify work location, start date, and any relocation support."}</li>
        <li>{"List open questions to resolve with the employer."}</li>
      </ul>
      <nav className="offer-sections" aria-label="Sections on this page">
        <a href="#compare-offers">Compare two offers</a>
        <a href="#permit-salary">Check a permit salary threshold</a>
        <a href="#take-home">Compare take-home pay</a>
      </nav>
      <OfferComparison />
      <PermitSalaryCheck />
      <TakeHomeComparison />
    </main>
  );
}
