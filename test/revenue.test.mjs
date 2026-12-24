import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateRevenue } from '../src/revenue.js';
test('default calculator values', () =>
  assert.deepEqual(calculateRevenue(2500, 30, 15), {
    customers: 4.5,
    monthly: 11250,
    yearly: 135000,
  }));
test('zero conversion', () => assert.equal(calculateRevenue(2500, 30, 0).yearly, 0));
test('upper slider values', () => assert.equal(calculateRevenue(20000, 100, 50).yearly, 12000000));
test('invalid input rejected', () => {
  for (const args of [
    [NaN, 1, 1],
    [-1, 1, 1],
    [1, 1, 101],
  ])
    assert.throws(() => calculateRevenue(...args), RangeError);
});
