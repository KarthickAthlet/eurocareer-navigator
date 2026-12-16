import type { Metadata } from 'next';
import { authConfig } from '../../lib/supabase/config';
import { redirect } from 'next/navigation';
import { serverAuth } from '../../lib/supabase/server';
import Link from 'next/link';
import { signIn } from '../auth/actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Sign in | EuroCareer Navigator' };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const configured = authConfig();
  const client = configured ? await serverAuth() : null;
  if (client && (await client.auth.getUser()).data.user) redirect('/account');
  const { error } = await searchParams;

  return (
    <main>
      <h1>Sign in</h1>
      {error && <p role="alert">Sign-in could not be completed. Please try again.</p>}
      {configured ? (
        <form action={signIn}>
          <button type="submit">Continue with GitHub</button>
        </form>
      ) : (
        <section className="state-panel" data-tone="info" aria-labelledby="sign-in-off">
          <h2 id="sign-in-off">Account sign-in is switched off on this site</h2>
          <p>Everything still works: your applications, notes and plans are saved in this browser. Download a backup to keep a copy or move it to another device.</p>
          <div className="state-actions">
            <Link className="home-primary" href="/browser-backup">Back up this browser</Link>
            <Link href="/application-tracker">Open the application tracker</Link>
          </div>
        </section>
      )}
    </main>
  );
}
