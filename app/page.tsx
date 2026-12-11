import Link from 'next/link';
import { accountApplications } from './application-tracker/account-storage';
import CareerDashboard from './career-dashboard';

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
      <nav aria-label="Career tools">
        <Link href="/application-tracker">Application tracker</Link>
      </nav>
      <h1>EuroCareer Navigator</h1>
      <p>Explore career opportunities across Europe.</p>
      {/* MergeDelta pilot seeded regression: image without alt text, unnamed button, low-contrast text */}
      <img src="/app-icon-192.png" width={48} height={48} />
      <button type="button"><svg width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6" /></svg></button>
      <p style={{ color: '#c8d0d4', background: '#ffffff' }}>Plan your move with confidence.</p>
      <Link href="/jobs">Explore jobs</Link>{' · '}
      <Link href="/account">Account</Link>

      <CareerDashboard source={source} />

      <section aria-labelledby="who-it-helps">
        <h2 id="who-it-helps">Who it helps</h2>
        <p>Plan a European job search, shortlist roles, and keep track of your next steps.</p>
      </section>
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