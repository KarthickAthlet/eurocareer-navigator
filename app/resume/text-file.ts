export const maxResumeLength = 30000;

export function normalizeResumeText(raw: string) {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (text.includes('\u0000') || text.includes('\uFFFD') || !text.trim() || text.length > maxResumeLength) {
    throw new Error('Choose a non-empty UTF-8 text file with no more than 30,000 characters.');
  }
  return text;
}

export function resumeFilename(title: string) {
  const name = title.trim().replace(/[^\p{L}\p{N} -]/gu, '-').replace(/-+/g, '-').slice(0, 80).trim();
  return `${name || 'resume-draft'}.txt`;
}
