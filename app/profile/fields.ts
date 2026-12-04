export const groups = [
  { title: 'Background', fields: [
    { name: 'name', label: 'Name', initial: '' },
    { name: 'nationality', label: 'Nationality', initial: '' },
    { name: 'residence', label: 'Current residence', initial: '' },
    { name: 'experience', label: 'Professional experience', initial: 'Senior frontend software engineering', multiline: true },
    { name: 'education', label: 'Education', initial: '', multiline: true },
    { name: 'skills', label: 'Skills', initial: 'TypeScript, React, Next.js, frontend architecture, web performance, accessibility', multiline: true },
  ] },
  { title: 'Job preferences', fields: [
    { name: 'roles', label: 'Target roles', initial: 'Senior, Lead, Staff or Principal Frontend Engineer' },
    { name: 'countries', label: 'Target countries', initial: 'Germany, Netherlands, Ireland' },
    { name: 'cities', label: 'Preferred cities', initial: '' },
    { name: 'salary', label: 'Salary expectations and currency', initial: '' },
    { name: 'languages', label: 'Languages and proficiency (CEFR)', initial: '' },
    { name: 'workMode', label: 'Remote, hybrid or on-site preferences', initial: '' },
  ] },
  { title: 'Availability and relocation', fields: [
    { name: 'authorization', label: 'Work authorization', initial: '' },
    { name: 'relocation', label: 'Relocation requirements', initial: '', multiline: true },
    { name: 'family', label: 'Family relocation requirements', initial: '', multiline: true },
    { name: 'availability', label: 'Availability and notice period', initial: '' },
  ] },
] as const;

export const fields = groups.flatMap(({ fields }) => [...fields]);
export type Profile = Record<string, string>;

export function readProfile(value: unknown): Profile {
  const record = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return Object.fromEntries(fields.map((field) => {
    const value = record[field.name];
    const limit = 'multiline' in field ? 1500 : 200;
    return [field.name, typeof value === 'string' ? value.trim().slice(0, limit) : ''];
  }));
}
