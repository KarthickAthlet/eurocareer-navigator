type FeedResult = { checkedAt: string };
const failureCooldown = 60 * 60 * 1000;
const staleLifetime = 6 * failureCooldown;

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
      const age = now() - Date.parse(result.checkedAt);
      if (age < failureCooldown) return { result, stale: false };
      retryAfter = now() + failureCooldown;
      return fallback();
    }).catch((error: unknown) => {
      retryAfter = now() + Math.max(failureCooldown, error instanceof JobicyFetchError ? error.retryAfter : 0);
      return fallback();
    }).finally(() => { pending = null; });
    return pending;
  };
}
