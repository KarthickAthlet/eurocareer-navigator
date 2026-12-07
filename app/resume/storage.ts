export type ResumeDraft = { id: string; title: string; text: string };
export const resumeHandoffKey = 'eurocareer.resume-review-draft';
export const resumeStorageKey = 'eurocareer.resume-drafts';

export function decodeDrafts(raw: string | null): ResumeDraft[] {
  const parsed: unknown = JSON.parse(raw ?? '[]');
  if (!Array.isArray(parsed)) throw new Error('Invalid résumé drafts');
  return parsed.filter((entry): entry is ResumeDraft =>
    entry && typeof entry === 'object' && typeof entry.id === 'string' &&
    typeof entry.title === 'string' && typeof entry.text === 'string',
  );
}
