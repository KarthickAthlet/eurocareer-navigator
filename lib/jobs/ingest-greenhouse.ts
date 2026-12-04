import { normalizeGreenhouseBoard, type JobListing } from './greenhouse.ts';

type Board = { token: string; employer: string };
type Snapshot = {
  boardToken: string;
  checkedAt: string;
  listings: JobListing[];
  complete: boolean;
};

class FeedResponseError extends Error {
  readonly status: number;
  readonly retryAfter: number | null;

  constructor(status: number, retryAfter: number | null) {
    super(`Job provider returned HTTP ${status}`);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

function retryDelay(header: string | null, now: number) {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const date = Date.parse(header);
  return Number.isFinite(date) ? Math.max(0, date - now) : null;
}

export async function ingestGreenhouseBoard(
  board: Board,
  persist: (snapshot: Snapshot) => Promise<void>,
  options: {
    request?: typeof fetch;
    sleep?: (milliseconds: number) => Promise<void>;
    now?: () => Date;
  } = {},
) {
  if (!/^[a-z0-9][a-z0-9_-]{0,119}$/i.test(board.token) || !board.employer.trim()) {
    throw new Error('Invalid Greenhouse board configuration');
  }

  const request = options.request ?? fetch;
  const sleep = options.sleep ?? ((milliseconds) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds)));
  const now = options.now ?? (() => new Date());
  const url = `https://boards-api.greenhouse.io/v1/boards/${board.token}/jobs`;
  let attempts = 0;
  let response: Response;

  for (;;) {
    attempts++;
    try {
      response = await request(url, { signal: AbortSignal.timeout(10000), redirect: 'error' });
      if (response.ok) break;
      const retryAfter = retryDelay(response.headers.get('retry-after'), now().getTime());
      await response.body?.cancel();
      throw new FeedResponseError(response.status, retryAfter);
    } catch (error) {
      const retryable = !(error instanceof FeedResponseError) || error.status === 429 || error.status >= 500;
      const providerDelay = error instanceof FeedResponseError ? error.retryAfter ?? 0 : 0;
      if (!retryable || attempts >= 3 || providerDelay > 30000) throw error;
      await sleep(Math.max(1000 * 2 ** (attempts - 1), providerDelay));
    }
  }

  const payload: unknown = await response.json();
  const timestamp = now();
  const listings = normalizeGreenhouseBoard(payload, board, timestamp);
  const { jobs, meta } = payload as { jobs: unknown[]; meta?: { total?: unknown } };
  // A malformed row, duplicate, or incomplete provider count makes absence inconclusive.
  const complete = listings.length === jobs.length && meta?.total === jobs.length;
  const snapshot = { boardToken: board.token, checkedAt: timestamp.toISOString(), listings, complete };

  // Storage owns atomic update and expiry. Retrying transport must never replay a storage write.
  await persist(snapshot);
  return { attempts, count: listings.length, complete };
}

export function missingGreenhouseListings(snapshot: Snapshot, activeSourceIds: string[]) {
  if (!snapshot.complete) return [];
  const present = new Set(snapshot.listings.map(({ sourceId }) => sourceId));
  return activeSourceIds.filter((id) => id.startsWith(`${snapshot.boardToken}:`) && !present.has(id));
}
