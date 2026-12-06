import { isActivityEvent, type ActivityEvent } from './activity.ts';

import { calendarDate } from '../../lib/jobs/follow-up-calendar.ts';

const storageKey = 'eurocareer.applications';
export const statuses = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Closed'] as const;
type Status = (typeof statuses)[number];
export type Application = {
  id: string;
  role: string;
  employer: string;
  status: Status;
  createdAt?: string;
  location?: string;
  activity?: ActivityEvent[];
  interviewDate?: string | null;
  interviewNotes?: string | null;
  resumeVersion?: string | null;
  applicationAnswers?: string | null;
  listingUrl?: string;
  nextAction?: string;
  followUpDate?: string;
};

export function isApplication(value: unknown): value is Application {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<Application>;
  return typeof item.id === 'string' &&
    typeof item.role === 'string' &&
    typeof item.employer === 'string' &&
    (item.createdAt === undefined || (typeof item.createdAt === 'string' && Number.isFinite(Date.parse(item.createdAt)))) &&
    (item.location === undefined || (typeof item.location === 'string' && item.location.length <= 120)) &&
    (item.activity === undefined || (Array.isArray(item.activity) && item.activity.length <= 200 && item.activity.every(isActivityEvent))) &&
    (item.interviewDate == null || (typeof item.interviewDate === 'string' && calendarDate(item.interviewDate) !== null)) &&
    (item.interviewNotes == null || (typeof item.interviewNotes === 'string' && item.interviewNotes.length <= 4000)) &&
    (item.resumeVersion == null || (typeof item.resumeVersion === 'string' && item.resumeVersion.length <= 120)) &&
    (item.applicationAnswers == null || (typeof item.applicationAnswers === 'string' && item.applicationAnswers.length <= 8000)) &&
    statuses.some((status) => status === item.status);
}

export function readApplications(): Application[] {
  const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  return Array.isArray(saved) ? saved.filter(isApplication) : [];
}

export function writeApplications(applications: Application[]) {
  localStorage.setItem(storageKey, JSON.stringify(applications));
}
