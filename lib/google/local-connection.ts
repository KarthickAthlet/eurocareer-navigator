import { createHash, randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';

export function localGoogleConnection(path: string, name: string, scope: string) {
  const stateCookie = `eurocareer_${name}_state`;
  const sessionCookie = `eurocareer_${name}_session`;
  const sessions = new Map<string, { token: string; expires: number }>();
  const cookie = { httpOnly: true, sameSite: 'lax', path } as const;

  function config(request: NextRequest) {
    const origin = process.env.EUROCAREER_APP_URL;
    const clientId = process.env.EUROCAREER_GOOGLE_CLIENT_ID;
    const clientSecret = process.env.EUROCAREER_GOOGLE_CLIENT_SECRET;
    if (process.env.NODE_ENV !== 'development' || !origin || !clientId || !clientSecret ||
        !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
        new URL(request.url).origin !== origin) return null;
    return { origin, clientId, clientSecret, redirect: origin + path };
  }

  function returnToTracker(origin: string, status: 'connected' | 'error') {
    return NextResponse.redirect(new URL(`/application-tracker?${name}=${status}`, origin));
  }

  async function connect(request: NextRequest) {
    const settings = config(request);
    if (!settings) return NextResponse.json({ error: 'Local Google connection is disabled.' }, { status: 404 });
    const query = request.nextUrl.searchParams;
    if (query.get('connect') === '1') {
      const state = randomBytes(32).toString('base64url');
      const verifier = randomBytes(32).toString('base64url');
      const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      url.search = new URLSearchParams({
        client_id: settings.clientId, redirect_uri: settings.redirect, response_type: 'code', scope, state,
        code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
        access_type: 'online',
      }).toString();
      const response = NextResponse.redirect(url);
      response.cookies.set(stateCookie, `${state}.${verifier}`, { ...cookie, maxAge: 600 });
      return response;
    }

    const code = query.get('code');
    const [state, verifier] = request.cookies.get(stateCookie)?.value.split('.') ?? [];
    const failure = returnToTracker(settings.origin, 'error');
    failure.cookies.set(stateCookie, '', { ...cookie, maxAge: 0 });
    if (!state || !verifier || !code || query.get('state') !== state) return failure;
    try {
      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        body: new URLSearchParams({
          client_id: settings.clientId, client_secret: settings.clientSecret, code, code_verifier: verifier,
          redirect_uri: settings.redirect, grant_type: 'authorization_code',
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) return failure;
      const payload = await response.json();
      if (typeof payload.access_token !== 'string' || typeof payload.expires_in !== 'number' || payload.expires_in <= 0 ||
          typeof payload.scope !== 'string' || !payload.scope.split(' ').includes(scope)) return failure;
      const now = Date.now();
      for (const [key, value] of sessions) if (value.expires <= now) sessions.delete(key);
      if (sessions.size >= 16) return failure;
      const session = randomBytes(32).toString('base64url');
      const maxAge = Math.min(3600, Math.floor(payload.expires_in));
      sessions.set(session, { token: payload.access_token, expires: now + maxAge * 1000 });
      const result = returnToTracker(settings.origin, 'connected');
      result.cookies.set(stateCookie, '', { ...cookie, maxAge: 0 });
      result.cookies.set(sessionCookie, session, { ...cookie, maxAge });
      return result;
    } catch {
      return failure;
    }
  }

  function authorization(request: NextRequest) {
    const settings = config(request);
    if (!settings) return { error: 'Local Google connection is disabled.', status: 404 } as const;
    if (request.headers.get('origin') !== settings.origin) return { error: 'Invalid request origin.', status: 403 } as const;
    const session = sessions.get(request.cookies.get(sessionCookie)?.value ?? '');
    if (!session || session.expires <= Date.now()) return { error: 'Connect Google first.', status: 401 } as const;
    return { token: session.token };
  }

  return { connect, authorization };
}
