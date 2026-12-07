import type { Metadata } from 'next';
import { serverAuth } from '../../lib/supabase/server';
import ProfileEditor from './editor';
import { readProfile } from './fields';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Candidate profile | EuroCareer Navigator' };

export default async function CandidateProfile() {
  const client = await serverAuth();
  if (!client) return <ProfileEditor mode="browser" initialProfile={readProfile(null)} />;

  const { data: { user }, error: authError } = await client.auth.getUser();
  if (!user && (!authError || authError.name === 'AuthSessionMissingError')) {
    return <ProfileEditor mode="browser" initialProfile={readProfile(null)} />;
  }
  if (authError || !user) return (
    <main>
      <h1>Candidate profile</h1>
      <p role="alert">Your session could not be verified. Reload the page to try again.</p>
    </main>
  );

  const { data, error } = await client.from('candidate_profiles')
    .select('details')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) return (
    <main>
      <h1>Candidate profile</h1>
      <p role="alert">Your account profile could not be loaded. Reload the page to try again.</p>
    </main>
  );

  return <ProfileEditor mode="account" initialProfile={readProfile(data?.details)} />;
}
