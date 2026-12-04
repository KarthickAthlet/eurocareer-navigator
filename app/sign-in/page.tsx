import { authConfig } from '../../lib/supabase/config';
import { signIn } from '../auth/actions';

export const dynamic = 'force-dynamic';

export default async function SignIn({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const configured = authConfig();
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
