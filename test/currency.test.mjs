import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatAmount } from '../src/currency.js';
test('rand formatting', () => assert.equal(formatAmount(135000), 'R135,000'));
test('demonstration USD convention', () => assert.equal(formatAmount(499, 'USD'), '$49.90'));
test('invalid numbers', () => assert.throws(() => formatAmount(NaN), RangeError));
test('whole dollar amounts drop the cents', () => {
  assert.equal(formatAmount(2500, 'USD'), '$250');
  assert.equal(formatAmount(135000, 'USD'), '$13,500');
});
test('priced amounts keep the cents', () => assert.equal(formatAmount(999, 'USD'), '$99.90'));
