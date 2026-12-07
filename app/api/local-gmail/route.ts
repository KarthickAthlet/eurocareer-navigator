import { NextResponse, type NextRequest } from 'next/server';
import { localGoogleConnection } from '../../../lib/google/local-connection';
import { latestInboundReply } from '../../../lib/google/recruiter-reply';

const connection = localGoogleConnection('/api/local-gmail', 'gmail', 'https://www.googleapis.com/auth/gmail.metadata');
export const GET = connection.connect;

export async function POST(request: NextRequest) {
  const auth = connection.authorization(request);
  if ('error' in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const payload = await request.json().catch(() => null);
  if (typeof payload?.thread !== 'string' || !/^[a-f0-9]{8,32}$/i.test(payload.thread)) {
    return NextResponse.json({ error: 'Enter a Gmail API thread ID.' }, { status: 400 });
  }

  try {
    const url = new URL(`https://gmail.googleapis.com/gmail/v1/users/me/threads/${payload.thread}`);
    url.search = new URLSearchParams({ format: 'metadata', fields: 'messages(internalDate,labelIds)' }).toString();
    const response = await fetch(url, { headers: { Authorization: `Bearer ${auth.token}` }, signal: AbortSignal.timeout(10_000) });
    if (response.status === 401) return NextResponse.json({ error: 'Reconnect Gmail and try again.' }, { status: 401 });
    if (response.status === 404) return NextResponse.json({ error: 'Gmail could not find that thread.' }, { status: 404 });
    if (response.ok) return NextResponse.json({ replyAt: latestInboundReply(await response.json()) });
  } catch {}
  return NextResponse.json({ error: 'Gmail could not check this thread. Try again later.' }, { status: 502 });
}
