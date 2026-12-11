import { isActivityEvent, type ActivityEvent } from './activity.ts';

import { calendarDate } from '../../lib/jobs/follow-up-calendar.ts';

const storageKey = 'eurocareer.applications';
const recoveryKey = 'eurocareer.applications.recovery';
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

function storedRows(raw: string | null): unknown[] {
  const saved: unknown = JSON.parse(raw ?? '[]');
  if (!Array.isArray(saved)) throw new Error('Invalid applications');
  return saved;
}

export type RecoveryCopy = { savedAt: string; raw: string };
const maxRecoveryCopies = 5;

export function recoveryCopies(): RecoveryCopy[] {
  const stored = localStorage.getItem(recoveryKey);
  if (stored === null) return [];
  try {
    const copies: unknown = JSON.parse(stored);
    if (Array.isArray(copies) && copies.every((copy) => typeof copy?.savedAt === 'string' && typeof copy?.raw === 'string')) {
      return copies;
    }
  } catch {
    // Earlier versions stored the unreadable text itself.
  }
  return [{ savedAt: '', raw: stored }];
}

function keepRecoveryCopy(raw: string) {
  const copies = recoveryCopies();
  if (copies.some((copy) => copy.raw === raw)) return;
  const next = [...copies, { savedAt: new Date().toISOString(), raw }].slice(-maxRecoveryCopies);
  localStorage.setItem(recoveryKey, JSON.stringify(next));
}

export function clearRecoveryCopies() {
  localStorage.removeItem(recoveryKey);
}

function readRows() {
  const raw = localStorage.getItem(storageKey);
  try {
    return storedRows(raw);
  } catch (error) {
    if (raw !== null) keepRecoveryCopy(raw);
    throw error;
  }
}

// Rows that fail validation stay in storage untouched, so one bad record never hides the rest.
export function readApplications(): Application[] {
  return readRows().filter(isApplication);
}

export function setAsideApplicationCount() {
  try {
    return storedRows(localStorage.getItem(storageKey)).filter((row) => !isApplication(row)).length;
  } catch {
    return 0;
  }
}

export function unreadableApplications() {
  return localStorage.getItem(storageKey);
}

export function resetApplicationStorage() {
  localStorage.removeItem(storageKey);
}

export function writeApplications(applications: Application[]) {
  const setAside = readRows().filter((row) => !isApplication(row));
  localStorage.setItem(storageKey, JSON.stringify([...applications, ...setAside]));
}

export function validId(value: unknown) {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

function validListing(value: unknown) {
  if (value === undefined) return true;
  if (typeof value !== 'string' || value.length > 2048 || /\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function validRecord(record: unknown): record is Application {
  return isApplication(record) && validId(record.id) &&
    record.role.trim().length >= 1 && record.role.length <= 120 &&
    record.employer.trim().length >= 1 && record.employer.length <= 120 &&
    validListing(record.listingUrl) &&
    (record.nextAction === undefined || (typeof record.nextAction === 'string' && record.nextAction.length <= 160)) &&
    (record.followUpDate === undefined || calendarDate(record.followUpDate) !== null);
}
