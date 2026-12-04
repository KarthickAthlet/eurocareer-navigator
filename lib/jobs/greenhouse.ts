export type JobListing = {
  source: 'greenhouse';
  sourceId: string;
  employer: string;
  title: string;
  location: string | null;
  originalUrl: string;
  sourceUpdatedAt: string | null;
  checkedAt: string;
  sponsorship: 'unknown';
};

type Board = { token: string; employer: string };

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : null;
}

export function normalizeGreenhouseBoard(payload: unknown, board: Board, checkedAt: Date): JobListing[] {
  const jobs = record(payload)?.jobs;
  if (!Array.isArray(jobs)) throw new Error('Invalid Greenhouse board response');

  const checkedAtIso = checkedAt.toISOString();
  const listings = new Map<string, JobListing>();
  for (const value of jobs) {
    const job = record(value);
    if (!job || typeof job.id !== 'number' || !Number.isSafeInteger(job.id) || job.id <= 0 ||
        typeof job.title !== 'string' || !job.title.trim() || typeof job.absolute_url !== 'string') continue;

    let url: URL;
    try {
      url = new URL(job.absolute_url);
    } catch {
      continue;
    }
    if (url.protocol !== 'https:' || url.username || url.password) continue;

    const sourceId = `${board.token}:${job.id}`;
    if (listings.has(sourceId)) continue;
    const location = record(job.location)?.name;
    const updated = typeof job.updated_at === 'string' ? Date.parse(job.updated_at) : NaN;
    listings.set(sourceId, {
      source: 'greenhouse',
      sourceId,
      employer: board.employer,
      title: job.title.trim(),
      location: typeof location === 'string' ? location.trim() || null : null,
      originalUrl: url.href,
      sourceUpdatedAt: Number.isFinite(updated) ? new Date(updated).toISOString() : null,
      checkedAt: checkedAtIso,
      sponsorship: 'unknown',
    });
  }
  return [...listings.values()];
}
