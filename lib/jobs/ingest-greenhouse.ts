import { normalizeGreenhouseBoard, type JobListing } from './greenhouse.ts';
import { fetchProvider, type ProviderFetchOptions } from './provider-fetch.ts';

type Board = { token: string; employer: string };
type Snapshot = {
  boardToken: string;
  checkedAt: string;
  listings: JobListing[];
  complete: boolean;
};

export async function ingestGreenhouseBoard(
  board: Board,
  persist: (snapshot: Snapshot) => Promise<void>,
  options: ProviderFetchOptions = {},
) {
  if (!/^[a-z0-9][a-z0-9_-]{0,119}$/i.test(board.token) || !board.employer.trim()) {
    throw new Error('Invalid Greenhouse board configuration');
  }

  const now = options.now ?? (() => new Date());
  const { response, attempts } = await fetchProvider(`https://boards-api.greenhouse.io/v1/boards/${board.token}/jobs`, options);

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
