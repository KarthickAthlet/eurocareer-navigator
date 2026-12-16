'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { readApplications } from './application-tracker/application-storage';
import NavIcon from './nav-icons';

type Counts = { applications: number; due: number };

// Counts come from applications saved in this browser and refresh on every page change.
function browserCounts(): Counts | null {
  try {
    const applications = readApplications();
    const now = new Date();
    const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('-');
    const due = applications.filter(({ status, followUpDate }) =>
      status !== 'Closed' && typeof followUpDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(followUpDate) && followUpDate <= today).length;
    return { applications: applications.length, due };
  } catch {
    return null;
  }
}

// Pages without their own sidebar item highlight the item they belong to.
const parents: Record<string, string> = {
  '/sponsorship-guide': '/jobs',
  '/application-checklist': '/application-tracker',
  '/recruiter-questions': '/recruiters',
  '/career-assistant': '/account',
  '/sign-in': '/account',
};

function currentState(pathname: string, href: string) {
  if (pathname === href) return 'page' as const;
  if (href !== '/' && pathname.startsWith(href + '/')) return 'location' as const;
  if (parents[pathname] === href) return 'location' as const;
  return undefined;
}

const groups = [
  { name: 'Overview', links: [{ href: '/', icon: 'home', label: 'Home' }] },
  { name: 'Discover', links: [{ href: '/jobs', icon: 'search', label: 'Find jobs' }, { href: '/countries', icon: 'pin', label: 'Explore destinations' }, { href: '/search-planning', icon: 'compass', label: 'Search planning' }] },
  { name: 'Pipeline', links: [
    { href: '/application-tracker', icon: 'board', label: 'Application tracker' },
    { href: '/follow-ups', icon: 'bell', label: 'Follow-ups' },
    { href: '/recruiters', icon: 'people', label: 'Recruiter contacts' },
  ] },
  { name: 'Preparation', links: [
    { href: '/profile', icon: 'person', label: 'Candidate profile' },
    { href: '/resume', icon: 'document', label: 'Résumé drafts' },
    { href: '/interview-prep', icon: 'chat', label: 'Interview practice' },
    { href: '/skill-roadmap', icon: 'steps', label: 'Skill roadmap' },
    { href: '/language-practice', icon: 'language', label: 'Language practice' },
  ] },
  { name: 'Relocate', links: [
    { href: '/offer-review', icon: 'scale', label: 'Compare offers' },
    { href: '/relocation-checklist', icon: 'route', label: 'Relocation plan' },
    { href: '/relocation-budget', icon: 'wallet', label: 'Moving budget' },
    { href: '/document-readiness', icon: 'folder', label: 'Documents' },
    { href: '/work-permits', icon: 'shield', label: 'Work permits' },
  ] },
  { name: 'Settings', links: [
    { href: '/account', icon: 'account', label: 'Account' },
    { href: '/browser-backup', icon: 'backup', label: 'Data & backup' },
  ] },
] as const;

export default function WorkspaceNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [counts, setCounts] = useState<Counts | null>(null);

  useEffect(() => {
    setCounts(browserCounts());
    function refresh(event: StorageEvent) {
      if (event.key === null || event.key === 'eurocareer.applications') setCounts(browserCounts());
    }
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButton.current?.focus();
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  return (
    <aside className="workspace-sidebar">
      <Link className="workspace-brand" href="/">EuroCareer Navigator</Link>
      <button ref={menuButton} className="workspace-menu" type="button" aria-controls="workspace-navigation" aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}>Menu</button>
      <nav id="workspace-navigation" aria-label="Main navigation" data-open={menuOpen}>
        {groups.map(({ name, links }) => (
          <div className="workspace-nav-group" key={name}>
            <p>{name}</p>
            <ul>
              {links.map(({ href, icon, label }) => {
                const badge = href === '/application-tracker' && counts?.applications
                  ? { value: counts.applications, text: `${counts.applications} saved`, urgent: false }
                  : href === '/follow-ups' && counts?.due
                    ? { value: counts.due, text: `${counts.due} due`, urgent: true }
                    : null;
                return (
                <li key={href}>
                  <Link href={href} onClick={() => setMenuOpen(false)}
                    aria-current={currentState(pathname, href)}>
                    <NavIcon name={icon} />
                    <span className="nav-label">{label}</span>
                    {badge && <span className={badge.urgent ? 'nav-badge nav-badge-urgent' : 'nav-badge'}>
                      <span aria-hidden="true">{badge.value}</span><span className="visually-hidden">, {badge.text}</span>
                    </span>}
                  </Link>
                </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
