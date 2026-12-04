import { NextResponse } from 'next/server';
import { authConfig } from '../../../lib/supabase/config';
import { serverAuth } from '../../../lib/supabase/server';

export async function GET(request: Request) {
  const config = authConfig();
  if (!config) return new Response('Sign-in is unavailable.', { status: 503 });

  const code = new URL(request.url).searchParams.get('code');
  const client = await serverAuth({ writable: true });
  if (code && client) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) {
      const response = NextResponse.redirect(new URL('/account', config.origin));
      response.headers.set('Cache-Control', 'private, no-store');
      return response;
    }
  }

  return NextResponse.redirect(new URL('/sign-in?error=1', config.origin));
}
