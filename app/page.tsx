import Link from 'next/link';
import { accountApplications } from './application-tracker/account-storage';
import CareerDashboard from './career-dashboard';
import './home.css';

const guideGroups = [
  {
    title: 'Plan your search',
    links: [
      { href: '/countries', label: 'Explore destinations' },
      { href: '/search-planning', label: 'Plan your job search' },
      { href: '/sponsorship-guide', label: 'Read sponsorship signals' },
    ],
  },
  {
    title: 'Apply and interview',
    links: [
      { href: '/application-checklist', label: 'Prepare an application' },
      { href: '/recruiter-questions', label: 'Plan your recruiter questions' },
      { href: '/interview-prep', label: 'Prepare for interviews' },
    ],
  },
  {
    title: 'Decide and relocate',
    links: [
      { href: '/offer-review', label: 'Review an offer' },
      { href: '/relocation-checklist', label: 'Plan a relocation' },
    ],
  },
];

export const dynamic = 'force-dynamic';

export default async function Home() {
  const source = await accountApplications();
  return (
    <main>
      <h1>Your job search in Europe</h1>
      <p>Find roles, track your applications and plan your move in one place.</p>
      <div className="home-actions">
        <Link className="home-primary" href="/jobs">Find jobs</Link>
        <Link className="home-secondary" href="/application-tracker#add-application">Add an application</Link>
      </div>

      <CareerDashboard source={source} />

      <nav aria-labelledby="career-guides">
        <h2 id="career-guides">Career guides</h2>
        {guideGroups.map(({ title, links }) => (
          <div key={title}>
            <h3>{title}</h3>
            <ul>
              {links.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 32 }}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </main>
  );
}