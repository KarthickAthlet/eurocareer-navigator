import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Page not found | EuroCareer Navigator' };

export default function NotFound() {
  return (
    <main>
      <h1>Page not found</h1>
      <p>This address does not match a page in EuroCareer Navigator. It may have moved, or the link may be mistyped.</p>
      <ul className="not-found-links">
        <li><Link href="/">Go to the home page</Link></li>
        <li><Link href="/jobs">Find jobs</Link></li>
        <li><Link href="/application-tracker">Open your application tracker</Link></li>
      </ul>
    </main>
  );
}
