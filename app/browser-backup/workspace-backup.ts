import { isApplication } from '../application-tracker/application-storage.ts';

const tools = [
  { key: 'eurocareer.applications', label: 'Job applications', format: 'applications' },
  { key: 'eurocareer.candidate-profile', label: 'Candidate profile', format: 'object' },
  { key: 'eurocareer.resume-drafts', label: 'Résumé drafts', format: 'array' },
  { key: 'eurocareer.recruiter-contacts', label: 'Recruiter contacts', format: 'array' },
  { key: 'eurocareer.interview-practice', label: 'Interview practice', format: 'object' },
  { key: 'eurocareer.saved-job-searches', label: 'Saved job searches', format: 'array' },
  { key: 'eurocareer.search-shortcuts', label: 'Search shortcuts', format: 'array' },
  { key: 'eurocareer.skill-roadmap', label: 'Skill roadmap', format: 'array' },
  { key: 'eurocareer.relocation-checklist', label: 'Relocation checklist', format: 'array' },
  { key: 'eurocareer.relocation-timeline', label: 'Relocation timeline', format: 'object' },
  { key: 'eurocareer.relocation-date', label: 'Move date', format: 'date' },
  { key: 'eurocareer.language-practice', label: 'Language practice', format: 'array' },
  { key: 'eurocareer.city-shortlist', label: 'City shortlist', format: 'array' },
  { key: 'eurocareer.document-readiness', label: 'Documents', format: 'array' },
  { key: 'eurocareer.guide-progress', label: 'Career guide progress', format: 'object' },
] as const;

const gmailPrefix = 'eurocareer.gmail-thread.';
const gmailKey = /^eurocareer\.gmail-thread\.[0-9a-f-]{36}$/i;

type Format = (typeof tools)[number]['format'] | 'gmail';
export type Entry = { key: string; label: string; raw: string; format: Format };
export type WorkspaceBackup = {
  kind: 'EuroCareer browser workspace';
  version: 2;
  entries: Record<string, string>;
  descriptions: Record<string, string>;
};
type Store = Pick<Storage, 'getItem' | 'setItem'> & { keys(): string[] };
export const maxBackupBytes = 10 * 1024 * 1024;
export type RestoreMode = 'empty' | 'replace';

export function browserStore(storage: Storage): Store {
  return {
    getItem: (key) => storage.getItem(key),
    setItem: (key, value) => storage.setItem(key, value),
    keys: () => Array.from({ length: storage.length }, (_, index) => storage.key(index) ?? '').filter(Boolean),
  };
}

export function exportWorkspace(storage: Store, descriptions: Record<string, string> = {}): WorkspaceBackup {
  const keys = [...tools.map(({ key }) => key), ...storage.keys().filter((key) => gmailKey.test(key)).sort()];
  const entries = Object.fromEntries(keys.flatMap((key) => {
    const raw = storage.getItem(key);
    return raw === null ? [] : [[key, raw]];
  }));
  return { kind: 'EuroCareer browser workspace', version: 2, entries, descriptions };
}

function validRaw(raw: string, format: Format) {
  if (format === 'gmail') return /^[a-f0-9]{8,32}$/i.test(raw);
  if (format === 'date') {
    const time = Date.parse(raw + 'T00:00:00Z');
    return /^\d{4}-\d{2}-\d{2}$/.test(raw) && Number.isFinite(time) && new Date(time).toISOString().startsWith(raw);
  }
  try {
    const value: unknown = JSON.parse(raw);
    if (format === 'applications') return Array.isArray(value) && value.every(isApplication);
    return format === 'array' ? Array.isArray(value) : Boolean(value && typeof value === 'object' && !Array.isArray(value));
  } catch {
    return false;
  }
}

export function inspectWorkspace(raw: string): { items: Entry[]; descriptions: Record<string, string>; skipped: number } {
  const backup = JSON.parse(raw) as (Omit<Partial<WorkspaceBackup>, 'version'> & { version?: unknown }) | null;
  if (backup?.kind !== 'EuroCareer browser workspace' || (backup.version !== 1 && backup.version !== 2) ||
      !backup.entries || typeof backup.entries !== 'object' || Array.isArray(backup.entries)) {
    throw new Error('Invalid workspace backup');
  }
  const entries = backup.entries as Record<string, unknown>;
  const items: Entry[] = [];
  for (const { key, label, format } of tools) {
    const value = entries[key];
    if (Object.hasOwn(entries, key) && typeof value === 'string' && validRaw(value, format)) items.push({ key, label, raw: value, format });
  }
  const links = Object.keys(entries).filter((key) => gmailKey.test(key) && typeof entries[key] === 'string' && validRaw(entries[key] as string, 'gmail'));
  for (const key of links) items.push({ key, label: `Gmail thread link (${key.slice(gmailPrefix.length, gmailPrefix.length + 8)}…)`, raw: entries[key] as string, format: 'gmail' });
  const descriptions = backup.version === 2 && backup.descriptions && typeof backup.descriptions === 'object' && !Array.isArray(backup.descriptions)
    ? Object.fromEntries(Object.entries(backup.descriptions).filter(([id, text]) =>
        /^[0-9a-f-]{36}$/i.test(id) && typeof text === 'string' && text.length <= 60000))
    : {};
  return { items, descriptions, skipped: Object.keys(entries).length - items.length };
}

function mergeApplications(current: string, incoming: string) {
  const existing: unknown = JSON.parse(current);
  if (!Array.isArray(existing)) throw new Error('Unreadable applications');
  const ids = new Set(existing.map((item) => (item as { id?: unknown })?.id));
  const additions = (JSON.parse(incoming) as { id: string }[]).filter(({ id }) => !ids.has(id));
  return { merged: JSON.stringify([...existing, ...additions]), added: additions.length };
}

export function restoreWorkspace(storage: Pick<Storage, 'getItem' | 'setItem'>, items: Entry[], mode: RestoreMode = 'empty') {
  const result = { restored: 0, existing: 0, failed: 0 };
  for (const { key, raw, format } of items) {
    try {
      const current = storage.getItem(key);
      if (current === null) {
        storage.setItem(key, raw);
        result.restored++;
      } else if (format === 'applications') {
        // Applications are always merged by ID so neither side loses records.
        const { merged, added } = mergeApplications(current, raw);
        if (added) {
          storage.setItem(key, merged);
          result.restored++;
        } else result.existing++;
      } else if (mode === 'replace' && current !== raw) {
        storage.setItem(key, raw);
        result.restored++;
      } else result.existing++;
    } catch {
      result.failed++;
    }
  }
  return result;
}
