import type { Metadata } from 'next';
import { authConfig } from '../../lib/supabase/config';
import { redirect } from 'next/navigation';
import { serverAuth } from '../../lib/supabase/server';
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
      ) : <p>Sign-in is unavailable in this environment.</p>}
    </main>
  );
}
