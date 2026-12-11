export function latestInboundReply(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object' || !('messages' in payload) || !Array.isArray(payload.messages)) return null;
  const messages = payload.messages.flatMap((value: unknown) => {
    if (!value || typeof value !== 'object') return [];
    const { internalDate, labelIds } = value as { internalDate?: unknown; labelIds?: unknown };
    if (typeof internalDate !== 'string' || !/^\d+$/.test(internalDate) || !Array.isArray(labelIds)) return [];
    const time = Number(internalDate);
    if (!Number.isSafeInteger(time) || time > Date.now() || ['DRAFT', 'TRASH', 'SPAM'].some((label) => labelIds.includes(label))) return [];
    return [{ time, sent: labelIds.includes('SENT') }];
  }).sort((a, b) => a.time - b.time);
  const firstSent = messages.find(({ sent }) => sent)?.time;
  if (firstSent === undefined) return null;
  const reply = messages.findLast(({ time, sent }) => !sent && time > firstSent);
  return reply ? new Date(reply.time).toISOString() : null;
}

export function gmailThreadId(input: string): string | null {
  const value = input.trim();
  if (/^[a-f0-9]{8,32}$/i.test(value)) return value.toLowerCase();
  // Older Gmail links end with the hexadecimal thread ID, for example …/#inbox/18c2f0a1b2c3d4e5.
  const match = /^https:\/\/mail\.google\.com\/mail\/[^#]*#[^/]+(?:\/[^/]+)*\/([a-f0-9]{8,32})$/i.exec(value);
  return match ? match[1].toLowerCase() : null;
}

export type ThreadSummary = { id: string; subject: string; from: string; at: string | null };

export function threadSummary(id: string, payload: unknown): ThreadSummary | null {
  if (!/^[a-f0-9]{8,32}$/i.test(id) || !payload || typeof payload !== 'object' || !('messages' in payload) || !Array.isArray(payload.messages)) return null;
  const messages = payload.messages as { internalDate?: unknown; payload?: { headers?: unknown } }[];
  const first = messages[0];
  const last = messages.at(-1);
  const headers = Array.isArray(first?.payload?.headers) ? first.payload.headers as { name?: unknown; value?: unknown }[] : [];
  const header = (name: string) => {
    const found = headers.find((item) => typeof item?.name === 'string' && item.name.toLowerCase() === name);
    return typeof found?.value === 'string' ? found.value.trim().slice(0, 200) : '';
  };
  const time = typeof last?.internalDate === 'string' && /^\d+$/.test(last.internalDate) ? Number(last.internalDate) : NaN;
  return { id, subject: header('subject') || '(no subject)', from: header('from'), at: Number.isSafeInteger(time) ? new Date(time).toISOString() : null };
}
