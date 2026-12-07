import OfflineSetup from './offline-setup';
import WorkspaceNav from './workspace-nav';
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
        <div className="workspace">
          <WorkspaceNav />
          <div className="workspace-content">
            <div id="page-content" tabIndex={-1}>{children}</div>
            <footer>
              <OfflineSetup />
              <p>EuroCareer Navigator · Career planning for Europe</p>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
