export type ListingDraft = { sourceId: string; role: string; employer: string; listingUrl: string; location?: string; description?: string };

export function isGreenhouseListingId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,119}:[1-9]\d{0,15}$/.test(value);
}

export const approvedListingSources = ['greenhouse', 'lever', 'ashby', 'personio', 'workable'] as const;

export function approvedListingSource(id: string) {
  const token = id.split(':', 1)[0];
  if (token.startsWith('lever--')) return 'lever';
  if (token.startsWith('ashby--')) return 'ashby';
  if (token.startsWith('personio--')) return 'personio';
  if (token.startsWith('workable--')) return 'workable';
  return 'greenhouse';
}

export function isApprovedListingId(value: unknown): value is string {
  return isGreenhouseListingId(value) || (typeof value === 'string' &&
    /^(lever|ashby|personio|workable)--[a-z0-9][a-z0-9_-]{0,109}:[a-z0-9-]{1,80}$/i.test(value));
}

export function listingDraft(row: { source_id: string; title: string; employer: string; original_url: string }): ListingDraft {
  return { sourceId: row.source_id, role: row.title.slice(0, 120), employer: row.employer.slice(0, 120), listingUrl: row.original_url };
}
