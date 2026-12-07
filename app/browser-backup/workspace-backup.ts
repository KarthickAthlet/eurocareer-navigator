const tools = [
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
  { key: 'eurocareer.document-readiness', label: 'Document readiness', format: 'array' },
] as const;

type Entry = { key: (typeof tools)[number]['key']; label: string; raw: string };
type Store = Pick<Storage, 'getItem' | 'setItem'>;
export const maxBackupBytes = 10 * 1024 * 1024;

export function exportWorkspace(storage: Store) {
  const entries = Object.fromEntries(tools.flatMap(({ key }) => {
    const raw = storage.getItem(key);
    return raw === null ? [] : [[key, raw]];
  }));
  return { kind: 'EuroCareer browser workspace', version: 1, entries };
}

function validRaw(raw: string, format: (typeof tools)[number]['format']) {
  if (format === 'date') {
    const time = Date.parse(raw + 'T00:00:00Z');
    return /^\d{4}-\d{2}-\d{2}$/.test(raw) && Number.isFinite(time) && new Date(time).toISOString().startsWith(raw);
  }
  try {
    const value: unknown = JSON.parse(raw);
    return format === 'array' ? Array.isArray(value) : Boolean(value && typeof value === 'object' && !Array.isArray(value));
  } catch {
    return false;
  }
}

export function inspectWorkspace(raw: string): { items: Entry[]; skipped: number } {
  const backup = JSON.parse(raw) as Partial<ReturnType<typeof exportWorkspace>> | null;
  if (backup?.kind !== 'EuroCareer browser workspace' || backup.version !== 1 ||
      !backup.entries || typeof backup.entries !== 'object' || Array.isArray(backup.entries)) {
    throw new Error('Invalid workspace backup');
  }
  const { entries } = backup;
  const items: Entry[] = [];
  for (const { key, label, format } of tools) {
    if (!Object.hasOwn(entries, key)) continue;
    const rawValue = entries[key];
    if (typeof rawValue === 'string' && validRaw(rawValue, format)) items.push({ key, label, raw: rawValue });
  }
  return { items, skipped: Object.keys(entries).length - items.length };
}

export function restoreWorkspace(storage: Store, items: Entry[]) {
  const result = { restored: 0, existing: 0, failed: 0 };
  for (const { key, raw } of items) {
    try {
      if (storage.getItem(key) !== null) {
        result.existing++;
        continue;
      }
      storage.setItem(key, raw);
      result.restored++;
    } catch {
      result.failed++;
    }
  }
  return result;
}
