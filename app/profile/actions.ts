'use server';

import { serverAuth } from '../../lib/supabase/server';
import { readProfile } from './fields';

export async function saveAccountProfile(input: unknown) {
  const client = await serverAuth({ writable: true });
  if (!client) return { error: 'Account storage is unavailable.' };

  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) return { error: 'Sign in again before saving your profile.' };

  const { error } = await client.from('candidate_profiles').upsert({
    user_id: user.id,
    details: readProfile(input),
  }, { onConflict: 'user_id' });

  return error ? { error: 'Your profile could not be saved. Your entries are still in the form.' } : { error: null };
}
