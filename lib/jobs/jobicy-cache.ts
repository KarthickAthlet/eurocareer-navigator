type FeedResult = { checkedAt: string };
const failureCooldown = 60 * 60 * 1000;
const staleLifetime = 6 * failureCooldown;
// The page cache revalidates hourly and may hand back the previous entry while it refreshes.
// Only an entry older than two refresh periods means a refresh actually failed.
const staleAfter = 2 * failureCooldown;

export class JobicyFetchError extends Error {
  retryAfter: number;

  constructor(response: Response) {
    super(`Jobicy returned HTTP ${response.status}`);
    const retryHeader = response.headers.get('Retry-After');
    const seconds = retryHeader && /^\d+$/.test(retryHeader) ? Number(retryHeader) : 0;
    this.retryAfter = Number.isFinite(seconds) ? seconds * 1000 : 0;
  }
}

export function cacheJobicyFeed<T extends FeedResult>(load: () => Promise<T>, now = Date.now) {
  type Snapshot = { result: T | null; stale: boolean };
  let lastGood: T | null = null;
  let retryAfter = 0;
  let pending: Promise<Snapshot> | null = null;

  function fallback(): Snapshot {
    const result = lastGood && now() - Date.parse(lastGood.checkedAt) <= staleLifetime ? lastGood : null;
    return { result, stale: result !== null };
  }

  return function currentListings() {
    if (now() < retryAfter) return Promise.resolve(fallback());
    pending ??= load().then((result) => {
      lastGood = result;
      return { result, stale: now() - Date.parse(result.checkedAt) >= staleAfter };
    }).catch((error: unknown) => {
      retryAfter = now() + Math.max(failureCooldown, error instanceof JobicyFetchError ? error.retryAfter : 0);
      return fallback();
    }).finally(() => { pending = null; });
    return pending;
  };
}
