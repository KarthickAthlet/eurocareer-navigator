export function reviewResumeSkills(text: string, input: string) {
  const resume = text.normalize('NFC').replace(/\s+/g, ' ').toLowerCase();
  const seen = new Set<string>();
  return input.split(/[,;\n]/).flatMap((item) => {
    const skill = item.trim().normalize('NFC').replace(/\s+/g, ' ');
    const key = skill.toLowerCase();
    if (!key || seen.has(key)) return [];
    seen.add(key);
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`(?:^|[^\\p{L}\\p{N}_+#])${escaped}(?=$|[^\\p{L}\\p{N}_+#])`, 'u');
    return [{ skill, mentioned: pattern.test(resume) }];
  });
}
