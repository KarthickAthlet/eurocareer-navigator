import assert from 'node:assert/strict';
import test from 'node:test';
import { salaryCriteria, comparePermitSalary } from './permit-salary.ts';

test('compares cents and withholds results outside the supported dates', () => {
  const criterion = salaryCriteria.find(({ id }) => id === 'de-reduced');
  assert.equal(comparePermitSalary(criterion, '2026-12-07', 45934.20), 'meets-amount');
  assert.equal(comparePermitSalary(criterion, '2026-12-07', 45934.19), 'below-amount');
  assert.equal(comparePermitSalary(criterion, '2027-01-01', 45934.20), 'outside-period');
  assert.equal(comparePermitSalary(criterion, '2026-12-07', NaN), 'invalid-salary');
});
