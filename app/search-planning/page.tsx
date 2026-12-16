import QuickCaptureBookmark from './quick-capture-bookmark';
import SearchShortcuts from './search-shortcuts';
import SavedSearches from "./saved-searches";
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: "Search planning | EuroCareer Navigator" };

export default function Page() {
  return (
    <main>
      <h1>Search planning</h1>
      <p>{"Create a routine around the roles and locations you want."}</p>
      <ul>
        <li>{"Pick a few target titles and locations."}</li>
        <li>{"Set aside time to review new postings and follow up."}</li>
        <li>{"Revisit your shortlist based on the responses you receive."}</li>
      </ul>
      <p><Link href="/application-tracker#add-application">Save a job from a link</Link></p>
      <p><Link href="/follow-ups?view=today">Open daily review</Link></p>
      <p><Link href="/career-assistant">Open career assistant</Link></p>
      <QuickCaptureBookmark />
      <SearchShortcuts />
      <SavedSearches />
    </main>
  );
}
