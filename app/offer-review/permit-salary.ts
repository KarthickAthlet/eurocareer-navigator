const germany = 'https://www.make-it-in-germany.com/en/visa-recognition/visa-types/eu-blue-card';
const netherlands = 'https://ind.nl/en/required-amounts-income-requirements';
const ireland = 'https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/economic-migration-policy/minimum-annual-remuneration/minimum-annual-remuneration-mar-thresholds.html';

// "announced" amounts were published in advance and still await the authority's own notice.
export type SalaryPeriod = { from: string; through?: string; amount: number; status: 'official' | 'announced' };
export type SalaryCriterion = { id: string; label: string; period: 'year' | 'month'; source: string; periods: SalaryPeriod[] };

export const recordedOn = '2026-12-11';

export const salaryCriteria: SalaryCriterion[] = [
  { id: 'de-standard', label: 'Germany · EU Blue Card standard rate', period: 'year', source: germany, periods: [
    { from: '2026-01-01', through: '2026-12-31', amount: 50700, status: 'official' },
    { from: '2027-01-01', through: '2027-12-31', amount: 53100, status: 'announced' },
  ] },
  { id: 'de-reduced', label: 'Germany · EU Blue Card reduced rate', period: 'year', source: germany, periods: [
    { from: '2026-01-01', through: '2026-12-31', amount: 45934.20, status: 'official' },
    { from: '2027-01-01', through: '2027-12-31', amount: 48108.60, status: 'announced' },
  ] },
  { id: 'nl-from-30', label: 'Netherlands · Highly skilled migrant aged 30 or above', period: 'month', source: netherlands, periods: [
    { from: '2026-01-01', through: '2026-12-31', amount: 5942, status: 'official' },
    { from: '2027-01-01', through: '2027-12-31', amount: 6168, status: 'announced' },
  ] },
  { id: 'nl-under-30', label: 'Netherlands · Highly skilled migrant under 30', period: 'month', source: netherlands, periods: [
    { from: '2026-01-01', through: '2026-12-31', amount: 4357, status: 'official' },
    { from: '2027-01-01', through: '2027-12-31', amount: 4523, status: 'announced' },
  ] },
  { id: 'nl-reduced', label: 'Netherlands · Highly skilled migrant reduced criterion', period: 'month', source: netherlands, periods: [
    { from: '2026-01-01', through: '2026-12-31', amount: 3122, status: 'official' },
    { from: '2027-01-01', through: '2027-12-31', amount: 3241, status: 'announced' },
  ] },
  { id: 'nl-blue-card', label: 'Netherlands · EU Blue Card', period: 'month', source: netherlands, periods: [
    { from: '2026-01-01', through: '2026-12-31', amount: 5942, status: 'official' },
    { from: '2027-01-01', through: '2027-12-31', amount: 6168, status: 'announced' },
  ] },
  { id: 'nl-blue-card-reduced', label: 'Netherlands · EU Blue Card recent graduate', period: 'month', source: netherlands, periods: [
    { from: '2026-01-01', through: '2026-12-31', amount: 4754, status: 'official' },
    { from: '2027-01-01', through: '2027-12-31', amount: 4935, status: 'announced' },
  ] },
  { id: 'ie-listed', label: 'Ireland · Critical Skills listed occupation, relevant degree', period: 'year', source: ireland, periods: [
    { from: '2026-03-01', amount: 40904, status: 'official' },
  ] },
  { id: 'ie-experience', label: 'Ireland · Critical Skills without a relevant degree', period: 'year', source: ireland, periods: [
    { from: '2026-03-01', amount: 68911, status: 'official' },
  ] },
  { id: 'ie-graduate', label: 'Ireland · Critical Skills qualifying recent graduate', period: 'year', source: ireland, periods: [
    { from: '2026-03-01', amount: 36848, status: 'official' },
  ] },
];

export type PermitComparison =
  | { result: 'outside-period' | 'invalid-salary' }
  | { result: 'meets-amount' | 'below-amount'; period: SalaryPeriod; latestRecorded: boolean };

export function comparePermitSalary(criterion: SalaryCriterion, date: string, salary: number): PermitComparison {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < criterion.periods[0].from) return { result: 'outside-period' };
  if (!Number.isFinite(salary) || salary < 0 || salary > Number.MAX_SAFE_INTEGER / 100) return { result: 'invalid-salary' };
  const matching = criterion.periods.find(({ from, through }) => from <= date && (!through || date <= through));
  // After the last recorded period, compare with the newest amount and say so, instead of giving no answer.
  const period = matching ?? criterion.periods.at(-1)!;
  const result = Math.round(salary * 100) >= Math.round(period.amount * 100) ? 'meets-amount' : 'below-amount';
  return { result, period, latestRecorded: !matching };
}
