'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

const groups = [
  { name: 'Overview', links: [{ href: '/', label: 'Home' }] },
  { name: 'Discover', links: [{ href: '/jobs', label: 'Find jobs' }, { href: '/countries', label: 'Explore destinations' }] },
  { name: 'Career workspace', links: [
    { href: '/application-tracker', label: 'Application tracker' },
    { href: '/follow-ups', label: 'Follow-ups' },
    { href: '/profile', label: 'Candidate profile' },
    { href: '/recruiters', label: 'Recruiter contacts' },
  ] },
  { name: 'Preparation', links: [
    { href: '/resume', label: 'Résumé drafts' },
    { href: '/interview-prep', label: 'Interview practice' },
    { href: '/skill-roadmap', label: 'Skill roadmap' },
    { href: '/language-practice', label: 'Language practice' },
  ] },
] as const;

export default function WorkspaceNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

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
              {links.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} onClick={() => setMenuOpen(false)}
                    aria-current={pathname === href ? 'page' : href !== '/' && pathname.startsWith(href + '/') ? 'location' : undefined}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
