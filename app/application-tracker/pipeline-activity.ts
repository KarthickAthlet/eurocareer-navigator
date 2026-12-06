import type { Application } from './application-storage';

export function needsReview(application: Application, now: number): boolean {
  if (application.status === 'Closed') return false;
  const lastActivity = Math.max(
    application.createdAt ? Date.parse(application.createdAt) : Number.NEGATIVE_INFINITY,
    ...(application.activity ?? []).map(({ at }) => Date.parse(at)),
  );
  return Number.isFinite(lastActivity) && now - lastActivity >= 14 * 24 * 60 * 60 * 1000;
}
