export const skillDraftKey = 'eurocareer.roadmap-skill-draft';
export const practiceDraftKey = 'eurocareer.roadmap-practice-draft';
export const maxPracticeLength = 240;
export const maxRoadmapSkillLength = 120;

export function normalizeSkillDraft(value: string | null) {
  return value?.trim().slice(0, maxRoadmapSkillLength).trimEnd() ?? '';
}
