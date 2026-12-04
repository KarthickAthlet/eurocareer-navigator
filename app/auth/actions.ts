'use server';

import { redirect } from 'next/navigation';
import { authConfig } from '../../lib/supabase/config';
import { serverAuth } from '../../lib/supabase/server';

export async function signIn() {
  const config = authConfig();
  const client = await serverAuth({ writable: true });
  if (!config || !client) redirect('/sign-in');

  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo: new URL('/auth/callback', config.origin).href },
  });
  if (error || !data.url) redirect('/sign-in?error=1');
  redirect(data.url);
}

export async function signOut() {
  const client = await serverAuth({ writable: true });
  if (!client) redirect('/sign-in');

  const { error } = await client.auth.signOut({ scope: 'local' });
  if (error) redirect('/account?error=1');
  redirect('/sign-in');
}
