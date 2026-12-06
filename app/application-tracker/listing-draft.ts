export type ListingDraft = { sourceId: string; role: string; employer: string; listingUrl: string; location?: string };

export function isGreenhouseListingId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,119}:[1-9]\d{0,15}$/.test(value);
}

export function listingDraft(row: { source_id: string; title: string; employer: string; original_url: string }): ListingDraft {
  return { sourceId: row.source_id, role: row.title.slice(0, 120), employer: row.employer.slice(0, 120), listingUrl: row.original_url };
}
