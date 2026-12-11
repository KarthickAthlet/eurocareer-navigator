import assert from 'node:assert/strict';
import test from 'node:test';
import { salaryCriteria, comparePermitSalary } from './permit-salary.ts';

const criterion = (id) => salaryCriteria.find((item) => item.id === id);

test('compares cents against the amount for the chosen date', () => {
  const reduced = criterion('de-reduced');
  assert.equal(comparePermitSalary(reduced, '2026-12-07', 45934.20).result, 'meets-amount');
  assert.equal(comparePermitSalary(reduced, '2026-12-07', 45934.19).result, 'below-amount');
  const next = comparePermitSalary(reduced, '2027-01-01', 45934.20);
  assert.equal(next.result, 'below-amount');
  assert.equal(next.period.amount, 48108.60);
  assert.equal(next.period.status, 'announced');
  assert.equal(next.latestRecorded, false);
  assert.equal(comparePermitSalary(reduced, '2026-12-07', NaN).result, 'invalid-salary');
  assert.equal(comparePermitSalary(reduced, '2025-12-31', 50000).result, 'outside-period');
});

test('dates after the records use the latest amount and say so', () => {
  const later = comparePermitSalary(criterion('de-standard'), '2028-03-01', 60000);
  assert.equal(later.result, 'meets-amount');
  assert.equal(later.period.amount, 53100);
  assert.equal(later.latestRecorded, true);
  const ireland = comparePermitSalary(criterion('ie-listed'), '2027-06-01', 40904);
  assert.equal(ireland.result, 'meets-amount');
  assert.equal(ireland.latestRecorded, false);
});

test('every criterion has ordered, non-overlapping periods', () => {
  for (const { id, periods } of salaryCriteria) {
    assert.ok(periods.length > 0, id);
    for (let index = 1; index < periods.length; index++) {
      assert.ok(periods[index - 1].through && periods[index - 1].through < periods[index].from, id);
    }
  }
});
