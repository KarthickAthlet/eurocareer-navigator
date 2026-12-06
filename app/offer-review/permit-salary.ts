const germany = 'https://www.make-it-in-germany.com/en/visa-recognition/visa-types/eu-blue-card';
const netherlands = 'https://ind.nl/en/required-amounts-income-requirements';
const ireland = 'https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/critical-skills-employment-permit/';

export const salaryCriteria = [
  { id: 'de-standard', label: 'Germany · EU Blue Card standard rate', amount: 50700, period: 'year', source: germany, from: '2026-01-01' },
  { id: 'de-reduced', label: 'Germany · EU Blue Card reduced rate', amount: 45934.20, period: 'year', source: germany, from: '2026-01-01' },
  { id: 'nl-from-30', label: 'Netherlands · Highly skilled migrant aged 30 or above, first application', amount: 5942, period: 'month', source: netherlands, from: '2026-01-01' },
  { id: 'nl-under-30', label: 'Netherlands · Highly skilled migrant under 30, first application', amount: 4357, period: 'month', source: netherlands, from: '2026-01-01' },
  { id: 'nl-reduced', label: 'Netherlands · Highly skilled migrant reduced criterion', amount: 3122, period: 'month', source: netherlands, from: '2026-01-01' },
  { id: 'ie-listed', label: 'Ireland · Critical Skills listed occupation, relevant qualification', amount: 40904, period: 'year', source: ireland, from: '2026-03-01' },
  { id: 'ie-graduate', label: 'Ireland · Critical Skills qualifying recent graduate', amount: 36848, period: 'year', source: ireland, from: '2026-03-01' },
] as const;

export const verifiedThrough = '2026-12-31';

export function comparePermitSalary(criterion: typeof salaryCriteria[number], date: string, salary: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < criterion.from || date > verifiedThrough) return 'outside-period';
  if (!Number.isFinite(salary) || salary < 0 || salary > Number.MAX_SAFE_INTEGER / 100) return 'invalid-salary';
  return Math.round(salary * 100) >= Math.round(criterion.amount * 100) ? 'meets-amount' : 'below-amount';
}
