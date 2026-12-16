import type { Metadata } from 'next';
import InterviewPractice from './practice';

export const metadata: Metadata = { title: "Interview practice | EuroCareer Navigator" };

export default function Page() {
  return (
    <main>
      <h1>Interview practice</h1>
      <p>{"Prepare short examples you can adapt to each conversation."}</p>
      <ul>
        <li>{"Choose an example of a difficult decision and explain your reasoning."}</li>
        <li>{"Describe your contribution and the result."}</li>
        <li>{"Prepare questions about the role, team, and hiring process."}</li>
      </ul>
      <InterviewPractice />
    </main>
  );
}
