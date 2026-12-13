import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { serverAuth } from '../../lib/supabase/server';
import SignOutForm from './sign-out-form';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Account | EuroCareer Navigator' };

export default async function Account({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const client = await serverAuth();
  if (!client) redirect('/sign-in');
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) redirect('/sign-in');

  const signOutError = (await searchParams).error;
  return (
    <main>
      <h1>Account</h1>
      <p>{user.email ? `Signed in as ${user.email}` : 'You are signed in.'}</p>
      {signOutError && <p role="alert">Sign-out failed. Please try again.</p>}
      <SignOutForm />
    </main>
  );
}
