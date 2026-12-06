export type RemoteListing = { id: number; title: string; company: string; region: string; url: string };

export function parseJobicyFeed(payload: unknown): RemoteListing[] {
  if (typeof payload !== 'object' || payload === null || !('jobs' in payload) || !Array.isArray(payload.jobs)) {
    throw new Error('Invalid Jobicy response');
  }
  const listings = new Map<number, RemoteListing>();
  for (const entry of payload.jobs) {
    if (!entry || !Number.isSafeInteger(entry.id) || entry.id <= 0 || typeof entry.url !== 'string') continue;
    const fields = [entry.jobTitle, entry.companyName, entry.jobGeo];
    if (fields.some((field) => typeof field !== 'string' || !field.trim())) continue;
    try {
      const url = new URL(entry.url);
      if (url.origin !== 'https://jobicy.com' || !url.pathname.startsWith('/jobs/') || url.username || url.password) continue;
      if (!listings.has(entry.id)) listings.set(entry.id, {
        id: entry.id,
        title: entry.jobTitle.trim().slice(0, 160),
        company: entry.companyName.trim().slice(0, 160),
        region: entry.jobGeo.trim().slice(0, 160),
        url: url.href,
      });
    } catch {
      continue;
    }
  }
  return [...listings.values()];
}

export function filterActiveListings(listings: RemoteListing[], payload: unknown): RemoteListing[] {
  if (typeof payload !== 'object' || payload === null || !('jobs' in payload) || !Array.isArray(payload.jobs)) {
    throw new Error('Invalid Jobicy availability response');
  }
  const active = new Set(payload.jobs.filter((entry) => entry?.status === 'active').map((entry) => entry.id));
  return listings.filter(({ id }) => active.has(id));
}
