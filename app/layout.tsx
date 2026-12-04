import Link from 'next/link';
import './shell.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'EuroCareer Navigator',
  description: 'Explore career opportunities across Europe.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#page-content">Skip to content</a>
        <header className="site-header">
          <nav aria-label="Main navigation">
            <Link href="/">Home</Link>
            <Link href="/jobs">Find jobs</Link>
            <Link href="/application-tracker">Application tracker</Link>
            <Link href="/profile">Candidate profile</Link>
          </nav>
        </header>
        <div id="page-content" tabIndex={-1}>{children}</div>
        <footer>
          <p>EuroCareer Navigator · Career planning for Europe</p>
        </footer>
      </body>
    </html>
  );
}
