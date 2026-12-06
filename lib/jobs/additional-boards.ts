import { personioJobs } from './personio-feed.ts';

type FeedBoard = { token: string; employer: string };
type FeedListing = { sourceId: string; title: string; location: string | null; originalUrl: string; sourceUpdatedAt: null };
type FeedSnapshot = { listings: FeedListing[]; complete: boolean };
type FeedOptions = { request?: typeof fetch };

const boardPattern = /^(lever|ashby|personio|workable)--([a-z0-9][a-z0-9_-]{0,109})$/;
const postingIdPattern = /^[a-z0-9-]{1,80}$/i;

export function additionalBoard(token: string) {
  const match = boardPattern.exec(token);
  if (!match) return null;
  const [, provider, name] = match;
  if (provider === 'lever') return { provider, url: `https://api.lever.co/v0/postings/${name}?mode=json`, host: 'jobs.lever.co' } as const;
  if (provider === 'ashby') return { provider, url: `https://api.ashbyhq.com/posting-api/job-board/${name}`, host: 'jobs.ashbyhq.com' } as const;
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(name)) return null;
  if (provider === 'personio') {
    const host = `${name}.jobs.personio.de`;
    return { provider, url: `https://${host}/xml?language=en`, host } as const;
  }
  return { provider: 'workable', url: `https://www.workable.com/api/accounts/${name}`, host: 'apply.workable.com' } as const;
}

export function normalizeAdditionalBoard(token: string, payload: unknown): FeedSnapshot {
  const source = additionalBoard(token);
  if (!source) throw new Error('Invalid additional board token');
  const rows: unknown = source.provider === 'lever' ? payload :
    payload && typeof payload === 'object' && 'jobs' in payload ? payload.jobs : null;
  if (!Array.isArray(rows)) throw new Error('Invalid job board response');

  const listings = new Map<string, FeedListing>();
  let complete = true;
  for (const value of rows) {
    if (!value || typeof value !== 'object') { complete = false; continue; }
    const row = value as Record<string, unknown>;
    if (source.provider === 'ashby' && row.isListed === false) continue;
    const link: unknown = source.provider === 'ashby' ? row.jobUrl : source.provider === 'lever' ? row.hostedUrl : row.shortlink ?? row.url;
    const categories = row.categories as { location?: unknown } | undefined;
    const location = source.provider === 'lever' ? categories?.location :
      typeof row.location === 'object' && row.location !== null && 'location_str' in row.location ? row.location.location_str : row.location;
    const title = source.provider === 'lever' ? row.text : row.title;
    let url: URL | null = null;
    try { if (typeof link === 'string') url = new URL(link); } catch {}
    const id = source.provider === 'ashby' ? url?.pathname.split('/').filter(Boolean).at(-1) : source.provider === 'workable' ? row.shortcode ?? row.id : row.id;
    if (!url || url.protocol !== 'https:' || url.hostname !== source.host || url.port || url.username || url.password ||
        typeof id !== 'string' || !postingIdPattern.test(id) || typeof title !== 'string' || !title.trim()) {
      complete = false;
      continue;
    }
    const sourceId = `${token}:${id}`;
    if (listings.has(sourceId)) { complete = false; continue; }
    listings.set(sourceId, {
      sourceId,
      title: title.trim(),
      location: typeof location === 'string' ? location.trim() || null : null,
      originalUrl: url.href,
      sourceUpdatedAt: null,
    });
  }
  return { listings: [...listings.values()], complete };
}

export async function ingestAdditionalBoard(board: FeedBoard, persist: (snapshot: FeedSnapshot) => Promise<void>, options: FeedOptions = {}) {
  const source = additionalBoard(board.token);
  if (!source || !board.employer.trim()) throw new Error('Invalid additional board');
  const response = await (options.request ?? fetch)(source.url, { signal: AbortSignal.timeout(10000), redirect: 'error' });
  if (!response.ok) throw new Error(`Job provider returned HTTP ${response.status}`);
  const payload = source.provider === 'personio' ? personioJobs(await response.text(), source.host) : await response.json();
  const snapshot = normalizeAdditionalBoard(board.token, payload);
  await persist(snapshot);
  return { attempts: 1, count: snapshot.listings.length, complete: snapshot.complete };
}
