export class FeedResponseError extends Error {
  readonly status: number;
  readonly retryAfter: number | null;

  constructor(status: number, retryAfter: number | null) {
    super(`Job provider returned HTTP ${status}`);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export type ProviderFetchOptions = {
  request?: typeof fetch;
  sleep?: (milliseconds: number) => Promise<void>;
  now?: () => Date;
};

function retryDelay(header: string | null, now: number) {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const date = Date.parse(header);
  return Number.isFinite(date) ? Math.max(0, date - now) : null;
}

// Up to three attempts for network errors, HTTP 429 and 5xx, with backoff that honours Retry-After up to 30 seconds.
export async function fetchProvider(url: string, options: ProviderFetchOptions = {}) {
  const request = options.request ?? fetch;
  const sleep = options.sleep ?? ((milliseconds) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds)));
  const now = options.now ?? (() => new Date());
  let attempts = 0;
  for (;;) {
    attempts++;
    try {
      const response = await request(url, { signal: AbortSignal.timeout(10000), redirect: 'error' });
      if (response.ok) return { response, attempts };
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
}
