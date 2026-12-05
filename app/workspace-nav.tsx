'use client';

import Link from 'next/link';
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
  { name: 'Relocation', links: [
    { href: '/work-permits', label: 'Work permit research' },
    { href: '/relocation-checklist', label: 'Relocation checklist' },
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

  return (
    <aside className="workspace-sidebar">
      <Link className="workspace-brand" href="/">EuroCareer Navigator</Link>
      <nav aria-label="Main navigation">
        {groups.map(({ name, links }) => (
          <div className="workspace-nav-group" key={name}>
            <p>{name}</p>
            <ul>
              {links.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} aria-current={pathname === href ? 'page' : undefined}>{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
