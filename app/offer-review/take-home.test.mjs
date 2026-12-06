import assert from 'node:assert/strict';
import test from 'node:test';
import { monthlyBudget } from './take-home.ts';

test('keeps payroll deductions separate from costs and reports a shortfall', () => {
  const input = { gross: 5000, incomeTax: 900, socialInsurance: 600, otherDeductions: 25.23, costs: 3500 };
  assert.deepEqual(monthlyBudget(input), { takeHome: 3474.77, afterCosts: -25.23 });
  assert.equal(monthlyBudget({ ...input, incomeTax: 5001 }), null);
  assert.equal(monthlyBudget({ ...input, costs: -1 }), null);
});
