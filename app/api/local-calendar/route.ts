import { NextResponse, type NextRequest } from 'next/server';
import { localGoogleConnection } from '../../../lib/google/local-connection';
import { interviewCalendarEvent } from '../../../lib/jobs/google-calendar-event';

const connection = localGoogleConnection('/api/local-calendar', 'calendar', 'https://www.googleapis.com/auth/calendar.events.owned');
export const GET = connection.connect;

export async function POST(request: NextRequest) {
  const auth = connection.authorization(request);
  if ('error' in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const event = interviewCalendarEvent(await request.json().catch(() => null));
  if (!event) return NextResponse.json({ error: 'Save a valid interview date first.' }, { status: 400 });
  try {
    const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=none', {
      method: 'POST', headers: { Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(event), signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 409) return NextResponse.json({ alreadyAdded: true });
    if (response.status === 401) return NextResponse.json({ error: 'Reconnect Google Calendar and try again.' }, { status: 401 });
    if (response.ok) return NextResponse.json({ added: true });
  } catch {}
  return NextResponse.json({ error: 'The Calendar event could not be added. Please try again.' }, { status: 502 });
}
