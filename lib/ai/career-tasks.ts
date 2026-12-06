type CareerTask = {
  title: string;
  contextLabel: string;
  requiresContext: boolean;
  instruction: string;
};

export const careerTasks = {
  fit: {
    title: 'Review job requirements',
    contextLabel: 'Your relevant experience',
    requiresContext: true,
    instruction: 'Compare the posting requirements with my experience. Summarize supported matches, missing evidence, and questions to ask. Provide exact excerpts for each match as evidence. Give no hiring prediction or eligibility conclusion. Describe visa sponsorship as unknown unless explicitly stated in the posting.',
  },
  resume: {
    title: 'Suggest résumé edits',
    contextLabel: 'Résumé text or bullets you want to tailor',
    requiresContext: true,
    instruction: 'Suggest specific résumé edits for this role. For each row, give a proposed line and a reason. Include contextExcerpt as the exact original line supporting the suggestion. If evidence is missing, ask a question instead of drafting a factual claim. Preserve all dates, metrics and seniority.',
  },
  draft: {
    title: 'Draft an application message',
    contextLabel: 'Message type and facts to use (cover letter, recruiter note, or follow-up)',
    requiresContext: true,
    instruction: 'Write one concise application message in the requested format. Return one row with the subject as heading and the draft as detail. Use only the supplied facts, use square-bracket placeholders for unknown names or missing details, and avoid invented commitments or dates.',
  },
} satisfies Record<string, CareerTask>;

export type CareerTaskId = keyof typeof careerTasks;

export function isCareerTask(value: unknown): value is CareerTaskId {
  return typeof value === 'string' && Object.hasOwn(careerTasks, value);
}

export function exactExcerpt(excerpt: string | undefined, source: string) {
  if (!excerpt) return;
  const compact = (text: string) => text.replace(/\s+/g, ' ').trim();
  const normalized = compact(excerpt);
  if (normalized.length >= 5 && compact(source).includes(normalized)) return normalized;
}
