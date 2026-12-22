import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp, fade, revenueEstimate, sceneProgress } from '../src/math.js';

test('clamp keeps values inside the requested interval', () => {
  assert.equal(clamp(-1), 0);
  assert.equal(clamp(2), 1);
  assert.equal(clamp(7, 3, 9), 7);
});

test('fade eases between its endpoints', () => {
  assert.equal(fade(0, 0.2, 0.8), 0);
  assert.ok(Math.abs(fade(0.5, 0.2, 0.8) - 0.5) < 1e-10);
  assert.equal(fade(1, 0.2, 0.8), 1);
});

test('scene progress accounts for the sticky viewport', () => {
  assert.equal(sceneProgress(100, 100, 1000, 400), 0);
  assert.equal(sceneProgress(400, 100, 1000, 400), 0.5);
  assert.equal(sceneProgress(900, 100, 1000, 400), 1);
});

test('the calculator matches the default reference values', () => {
  assert.deepEqual(revenueEstimate(2500, 30, 15), {
    customers: 4.5,
    monthly: 11250,
    yearly: 135000,
  });
});
