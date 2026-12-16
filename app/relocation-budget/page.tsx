import type { Metadata } from 'next';
import Link from 'next/link';
import BudgetCalculator from './calculator';

export const metadata: Metadata = { title: 'Moving budget | EuroCareer Navigator' };

export default function RelocationBudget() {
  return (
    <main>
      <h1>Moving budget</h1>
      <p>Estimate what you could have left each month and what you would need for the first month. Enter all amounts in the same currency.</p>
      <BudgetCalculator />
      <p><Link href="/relocation-checklist">Back to relocation checklist</Link></p>
    </main>
  );
}
