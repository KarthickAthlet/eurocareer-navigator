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
