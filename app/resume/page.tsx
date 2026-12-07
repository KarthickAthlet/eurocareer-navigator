import type { Metadata } from 'next';
import ResumeDrafts from './drafts';

export const metadata: Metadata = { title: 'Résumé drafts | EuroCareer Navigator' };

export default function ResumePage() {
  return (
    <main>
      <h1>Résumé drafts</h1>
      <p>Paste and edit résumé text for different roles. Drafts are saved in this browser and are visible to anyone using this browser profile.</p>
      <ResumeDrafts />
      <section aria-labelledby="europass-heading">
        <h2 id="europass-heading">Create a Europass CV</h2>
        <p>Download a résumé draft as text, then use its content in the official editor and download your Europass PDF there.</p>
        <p><a href="https://europass.europa.eu/en/create-europass-cv?lang=en">Open the Europass CV editor</a></p>
      </section>
    </main>
  );
}
