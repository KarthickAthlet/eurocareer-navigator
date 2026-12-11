import { statuses, type Application } from './application-storage.ts';

export type ActivityEvent =
  | { kind: 'status'; at: string; status: Application['status'] }
  | { kind: 'reply'; at: string };

export function isActivityEvent(value: unknown): value is ActivityEvent {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  if (typeof item.at !== 'string' || !Number.isFinite(Date.parse(item.at))) return false;
  return item.kind === 'reply' || (item.kind === 'status' && statuses.some((status) => status === item.status));
}

export function readActivity(value: unknown): ActivityEvent[] {
  return Array.isArray(value) ? value.filter(isActivityEvent).slice(-200) : [];
}

// Show an event's local calendar day in the same YYYY-MM-DD form as other tracker dates.
export function localActivityDate(at: string) {
  const date = new Date(at);
  if (!Number.isFinite(date.getTime())) return '';
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('-');
}
