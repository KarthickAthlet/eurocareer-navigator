const defaultWeights = {
  skills: 30,
  eligibility: 25,
  seniority: 15,
  language: 10,
  salary: 10,
  location: 5,
  domain: 5,
} as const;

type Criterion = keyof typeof defaultWeights;
type Evidence = 'matches' | 'does-not-match' | 'unknown';
type Eligibility = 'confirmed' | 'ineligible' | 'unknown';

export type CandidateMatchInput = {
  skills: string[];
  seniority?: string;
  languages?: string[];
  minimumSalary?: { annual: number; currency: string };
  locations?: string[];
  domains?: string[];
};

export type VacancyMatchInput = {
  requiredSkills?: string[];
  preferredSkills?: string[];
  seniority?: string;
  requiredLanguages?: string[];
  salary?: { maxAnnual: number; currency: string };
  locations?: string[];
  domains?: string[];
  eligibility?: Eligibility;
};

function normalized(values: string[] = []) {
  return [...new Set(values.map((value) => value.trim().toLowerCase()).filter(Boolean))];
}

function overlap(preferences?: string[], offered?: string[]): Evidence {
  const first = normalized(preferences);
  const second = normalized(offered);
  if (!first.length || !second.length) return 'unknown';
  return first.some((item) => second.includes(item)) ? 'matches' : 'does-not-match';
}

function salaryEvidence(candidate: CandidateMatchInput['minimumSalary'], vacancy: VacancyMatchInput['salary']): Evidence {
  if (!candidate || !vacancy || !candidate.currency.trim() ||
      candidate.currency.trim().toUpperCase() !== vacancy.currency.trim().toUpperCase() ||
      !Number.isFinite(candidate.annual) || !Number.isFinite(vacancy.maxAnnual) ||
      candidate.annual < 0 || vacancy.maxAnnual < 0) return 'unknown';

  return vacancy.maxAnnual >= candidate.annual ? 'matches' : 'does-not-match';
}

export function matchVacancy(
  candidate: CandidateMatchInput,
  vacancy: VacancyMatchInput,
  options: { weights?: Partial<Record<Criterion, number>>; requireConfirmedEligibility?: boolean } = {},
) {
  const weights = { ...defaultWeights, ...options.weights };
  if (Object.values(weights).some((weight) => !Number.isFinite(weight) || weight < 0 || weight > 100)) {
    throw new RangeError('Match weights must be between 0 and 100');
  }

  const candidateSkills = new Set(normalized(candidate.skills));
  const required = normalized(vacancy.requiredSkills);
  const preferred = normalized(vacancy.preferredSkills);
  const matchedRequired = required.filter((skill) => candidateSkills.has(skill));
  const missingRequired = required.filter((skill) => !candidateSkills.has(skill));
  const missingPreferred = preferred.filter((skill) => !candidateSkills.has(skill));
  const requiredLanguages = normalized(vacancy.requiredLanguages);
  const candidateLanguages = new Set(normalized(candidate.languages));
  const language = !requiredLanguages.length || !candidateLanguages.size
    ? 'unknown'
    : requiredLanguages.every((item) => candidateLanguages.has(item)) ? 'matches' : 'does-not-match';

  const evidence = {
    seniority: overlap(candidate.seniority ? [candidate.seniority] : [], vacancy.seniority ? [vacancy.seniority] : []),
    language,
    salary: salaryEvidence(candidate.minimumSalary, vacancy.salary),
    location: overlap(candidate.locations, vacancy.locations),
    domain: overlap(candidate.domains, vacancy.domains),
  } satisfies Record<Exclude<Criterion, 'skills' | 'eligibility'>, Evidence>;
  const skillFraction = required.length ? matchedRequired.length / required.length : null;
  const eligibility = vacancy.eligibility ?? 'unknown';

  const criteria = [
    { criterion: 'skills' as const, fraction: skillFraction },
    ...Object.entries(evidence).map(([criterion, state]) => ({
      criterion: criterion as keyof typeof evidence,
      fraction: state === 'unknown' ? null : Number(state === 'matches'),
    })),
  ];
  const breakdown = criteria.map(({ criterion, fraction }) => ({ criterion, fraction, weight: weights[criterion] }));
  const fitWeight = breakdown.reduce((sum, item) => sum + item.weight, 0);
  const knownWeight = breakdown.reduce((sum, item) => sum + (item.fraction === null ? 0 : item.weight), 0);
  const earnedWeight = breakdown.reduce((sum, item) => sum + (item.fraction ?? 0) * item.weight, 0);

  return {
    fitPercent: knownWeight ? Math.round(100 * earnedWeight / knownWeight) : null,
    evidenceCoveragePercent: fitWeight ? Math.round(100 * knownWeight / fitWeight) : null,
    breakdown,
    eligibility: { status: eligibility, weight: weights.eligibility },
    passesEligibilityFilter: !options.requireConfirmedEligibility || eligibility === 'confirmed',
    matchedRequired,
    missingRequired,
    missingPreferred,
  };
}
