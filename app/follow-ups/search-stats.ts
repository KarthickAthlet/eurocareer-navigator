import type { Application } from '../application-tracker/application-storage.ts';

import { countries } from '../countries/destinations.ts';

const countryNames = new Map<string, string>(countries.map(({ name }) => [name.toLowerCase(), name]));

type Stats = { applied: number; interviewing: number; offers: number; replyDays: number[] };

function sourceHost(url?: string) {
  if (!url) return 'Unknown source';
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.hostname.replace(/^www\./, '');
    }
  } catch {
    // Older imports may contain text in the listing URL field.
  }
  return 'Unknown source';
}

function accumulate(groups: Map<string, Stats>, key: string, interviewing: boolean, offer: boolean, replyDays?: number) {
  const stats = groups.get(key) ?? { applied: 0, interviewing: 0, offers: 0, replyDays: [] };
  stats.applied++;
  if (interviewing) stats.interviewing++;
  if (offer) stats.offers++;
  if (replyDays !== undefined) stats.replyDays.push(replyDays);
  groups.set(key, stats);
}

export function searchStats(applications: Application[]) {
  const bySource = new Map<string, Stats>();
  const byLocation = new Map<string, Stats>();
  const byCountry = new Map<string, Stats>();
  const totals = new Map<string, Stats>();
  for (const application of applications) {
    const history = application.activity ?? [];
    const reached = new Set(history.flatMap((event) => event.kind === 'status' ? [event.status] : []));
    reached.add(application.status);
    const interviewed = reached.has('Interviewing');
    const offered = reached.has('Offer');
    if (!reached.has('Applied') && !interviewed && !offered) continue;

    const appliedAt = Math.min(...history.flatMap((event) =>
      event.kind === 'status' && event.status === 'Applied' ? [Date.parse(event.at)] : []));
    const firstReply = Math.min(...history.flatMap((event) => {
      const at = Date.parse(event.at);
      return event.kind === 'reply' && at >= appliedAt ? [at] : [];
    }));
    const replyDays = Number.isFinite(firstReply) ? (firstReply - appliedAt) / 86400000 : undefined;
    accumulate(totals, 'All applications', interviewed, offered, replyDays);
    accumulate(bySource, sourceHost(application.listingUrl), interviewed, offered, replyDays);
    const location = application.location?.trim();
    const namedCountry = location?.split(',').at(-1)?.trim().toLowerCase();
    accumulate(byCountry, (namedCountry && countryNames.get(namedCountry)) || 'Unknown country', interviewed, offered, replyDays);
    accumulate(byLocation, location || 'Unknown location', interviewed, offered, replyDays);
  }
  return { totals, bySource, byLocation, byCountry };
}

export function medianReplyDays(days: number[]) {
  if (!days.length) return null;
  const sorted = [...days].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
