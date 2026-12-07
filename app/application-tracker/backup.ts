import { calendarDate } from '../../lib/jobs/follow-up-calendar.ts';
import { isApplication, type Application } from './application-storage.ts';

export function listingLink(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 2048) return;
  try {
    const url = new URL(value);
    if ((url.protocol === 'http:' || url.protocol === 'https:') && !url.username && !url.password) {
      return url.href;
    }
  } catch {
    // Older or manually edited browser data may contain an invalid link.
  }
}

function isBackupApplication(value: unknown): value is Application {
  return isApplication(value) &&
    (value.listingUrl === undefined || listingLink(value.listingUrl) !== undefined) &&
    (value.nextAction === undefined || typeof value.nextAction === 'string') &&
    (value.followUpDate === undefined ||
      calendarDate(value.followUpDate) !== null);
}

export function inspectApplicationBackup(json: string): { records: Application[]; invalidRows: number[] } | null {
  const value: unknown = JSON.parse(json);
  if (value === null || typeof value !== 'object') return null;
  const backup = value as { version?: unknown; applications?: unknown };
  if (backup.version !== 1 || !Array.isArray(backup.applications)) return null;
  const records: Application[] = [];
  const invalidRows: number[] = [];
  for (const [index, record] of backup.applications.entries()) {
    if (isBackupApplication(record)) records.push(record);
    else invalidRows.push(index + 1);
  }
  return { records, invalidRows };
}

export function parseApplicationBackup(json: string): Application[] | null {
  const backup = inspectApplicationBackup(json);
  return backup && !backup.invalidRows.length ? backup.records : null;
}
