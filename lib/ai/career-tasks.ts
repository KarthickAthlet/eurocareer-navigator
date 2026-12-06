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
