import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchVacancy } from './matching.ts';

test('explains skill fit while excluding unknown eligibility from strict results', () => {
  const result = matchVacancy(
    { skills: [' React ', 'react', 'TypeScript'] },
    { requiredSkills: ['React', 'GraphQL'], preferredSkills: ['Testing'] },
    { requireConfirmedEligibility: true },
  );
  assert.equal(result.fitPercent, 50);
  assert.equal(result.evidenceCoveragePercent, 40);
  assert.deepEqual(result.matchedRequired, ['react']);
  assert.deepEqual(result.missingRequired, ['graphql']);
  assert.deepEqual(result.missingPreferred, ['testing']);
  assert.equal(result.eligibility.status, 'unknown');
  assert.equal(result.passesEligibilityFilter, false);
});

test('leaves scores unknown with no usable evidence or mismatched currencies', () => {
  const result = matchVacancy(
    { skills: [], minimumSalary: { currency: 'EUR', annual: 80000 } },
    { salary: { currency: 'GBP', maxAnnual: 90000 } },
  );
  assert.equal(result.fitPercent, null);
  assert.equal(result.evidenceCoveragePercent, 0);
  assert.equal(result.breakdown.find(({ criterion }) => criterion === 'salary').fraction, null);
});

test('applies customizable fit weights separately from confirmed eligibility', () => {
  const result = matchVacancy(
    { skills: ['React'], seniority: 'Senior', languages: ['English'] },
    { requiredSkills: ['React'], seniority: 'Lead', requiredLanguages: ['English', 'German'], eligibility: 'confirmed' },
    { weights: { skills: 10, seniority: 20, language: 10 }, requireConfirmedEligibility: true },
  );
  assert.equal(result.fitPercent, 25);
  assert.equal(result.passesEligibilityFilter, true);
  assert.throws(() => matchVacancy({ skills: [] }, {}, { weights: { skills: -1 } }), RangeError);
});
