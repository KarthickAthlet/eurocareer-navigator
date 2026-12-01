import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <nav aria-label="Career tools">
        <Link href="/application-tracker">Application tracker</Link>
      </nav>
      <h1>EuroCareer Navigator</h1>
      <p>Explore career opportunities across Europe.</p>
      <Link href="/jobs">Explore jobs</Link>

      <section aria-labelledby="who-it-helps">
        <h2 id="who-it-helps">Who it helps</h2>
        <p>Plan a European job search, shortlist roles, and keep track of your next steps.</p>
      </section>
    </main>
  );
}