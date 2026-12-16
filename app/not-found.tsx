import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Page not found | EuroCareer Navigator' };

export default function NotFound() {
  return (
    <main>
      <h1>Page not found</h1>
      <p>This address does not match a page in EuroCareer Navigator. It may have moved, or the link may be mistyped.</p>
      <div className="state-actions">
        <Link className="home-primary" href="/">Go to the home page</Link>
        <Link href="/jobs">Find jobs</Link>
        <Link href="/application-tracker">Open your application tracker</Link>
      </div>
    </main>
  );
}
