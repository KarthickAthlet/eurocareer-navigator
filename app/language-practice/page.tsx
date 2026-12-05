import type { Metadata } from 'next';
import LanguagePractice from './practice';

export const metadata: Metadata = { title: 'Language practice | EuroCareer Navigator' };

export default function LanguagePracticePage() {
  return (
    <main>
      <h1>Language practice</h1>
      <p>Practise phrases for interviews and the first days at work. Your progress stays in this browser.</p>
      <LanguagePractice />
    </main>
  );
}
