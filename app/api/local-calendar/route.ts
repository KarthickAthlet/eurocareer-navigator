import { createHash, randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { interviewCalendarEvent } from '../../../lib/jobs/google-calendar-event';

const path = '/api/local-calendar';
const stateCookie = 'eurocareer_calendar_state';
const sessionCookie = 'eurocareer_calendar_session';
const scope = 'https://www.googleapis.com/auth/calendar.events.owned';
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
  return NextResponse.redirect(new URL(`/application-tracker?calendar=${status}`, origin));
}

export async function GET(request: NextRequest) {
  const settings = config(request);
  if (!settings) return NextResponse.json({ error: 'Local Calendar is disabled.' }, { status: 404 });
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

export async function POST(request: NextRequest) {
  const settings = config(request);
  if (!settings) return NextResponse.json({ error: 'Local Calendar is disabled.' }, { status: 404 });
  if (request.headers.get('origin') !== settings.origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const session = sessions.get(request.cookies.get(sessionCookie)?.value ?? '');
  if (!session || session.expires <= Date.now()) return NextResponse.json({ error: 'Connect Google Calendar first.' }, { status: 401 });
  const event = interviewCalendarEvent(await request.json().catch(() => null));
  if (!event) return NextResponse.json({ error: 'Save a valid interview date first.' }, { status: 400 });
  try {
    const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=none', {
      method: 'POST', headers: { Authorization: `Bearer ${session.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(event), signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 409) return NextResponse.json({ alreadyAdded: true });
    if (response.status === 401) return NextResponse.json({ error: 'Reconnect Google Calendar and try again.' }, { status: 401 });
    if (response.ok) return NextResponse.json({ added: true });
  } catch {}
  return NextResponse.json({ error: 'The Calendar event could not be added. Please try again.' }, { status: 502 });
}
