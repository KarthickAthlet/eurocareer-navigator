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
