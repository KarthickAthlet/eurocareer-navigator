import { NextResponse, type NextRequest } from 'next/server';
import { localGoogleConnection } from '../../../lib/google/local-connection';
import { latestInboundReply, threadSummary } from '../../../lib/google/recruiter-reply';

const connection = localGoogleConnection('/api/local-gmail', 'gmail', 'https://www.googleapis.com/auth/gmail.metadata');
export const GET = connection.connect;

const gmail = 'https://gmail.googleapis.com/gmail/v1/users/me/threads';

async function gmailJson(url: URL, token: string) {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000) });
  return { status: response.status, body: response.ok ? await response.json() : null };
}

async function recentThreads(token: string) {
  const list = await gmailJson(new URL(`${gmail}?maxResults=15&fields=threads(id)`), token);
  if (list.status !== 200) return list;
  const ids: string[] = Array.isArray(list.body?.threads)
    ? list.body.threads.flatMap((thread: { id?: unknown }) => typeof thread?.id === 'string' ? [thread.id] : [])
    : [];
  const threads = await Promise.all(ids.map(async (id) => {
    const url = new URL(`${gmail}/${id}`);
    url.search = new URLSearchParams([['format', 'metadata'], ['metadataHeaders', 'Subject'], ['metadataHeaders', 'From'],
      ['fields', 'messages(internalDate,payload/headers)']]).toString();
    const thread = await gmailJson(url, token);
    return thread.status === 200 ? threadSummary(id, thread.body) : null;
  }));
  return { status: 200, body: { threads: threads.filter(Boolean) } };
}

export async function POST(request: NextRequest) {
  const auth = connection.authorization(request);
  if ('error' in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const payload = await request.json().catch(() => null);

  try {
    if (payload?.recent === true) {
      const result = await recentThreads(auth.token);
      if (result.status === 401) return NextResponse.json({ error: 'Reconnect Gmail and try again.' }, { status: 401 });
      if (result.status === 200) return NextResponse.json(result.body);
    } else {
      if (typeof payload?.thread !== 'string' || !/^[a-f0-9]{8,32}$/i.test(payload.thread)) {
        return NextResponse.json({ error: 'Choose a Gmail thread.' }, { status: 400 });
      }
      const url = new URL(`${gmail}/${payload.thread}`);
      url.search = new URLSearchParams({ format: 'metadata', fields: 'messages(internalDate,labelIds)' }).toString();
      const result = await gmailJson(url, auth.token);
      if (result.status === 401) return NextResponse.json({ error: 'Reconnect Gmail and try again.' }, { status: 401 });
      if (result.status === 404) return NextResponse.json({ error: 'Gmail could not find that thread.' }, { status: 404 });
      if (result.status === 200) return NextResponse.json({ replyAt: latestInboundReply(result.body) });
    }
  } catch {}
  return NextResponse.json({ error: 'Gmail could not be checked. Try again later.' }, { status: 502 });
}
