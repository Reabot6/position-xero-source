import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markPoints, outroPoints, MARK_ASPECT } from '../src/mark.js';
function aspect(p) {
  const xs = p.map(([x]) => x),
    ys = p.map(([, y]) => y);
  return (Math.max(...xs) - Math.min(...xs)) / (Math.max(...ys) - Math.min(...ys));
}
test('reference header and fallback mark aspect', () => {
  assert.ok(Math.abs(aspect(markPoints()) - 100 / 88) < 1e-10);
  assert.equal(MARK_ASPECT, 100 / 88);
});
test('reference outro aspect', () =>
  assert.ok(Math.abs(aspect(outroPoints()) - 237 / 206) < 1e-10));
test('reference notch coordinates', () => {
  const p = markPoints(),
    x = p[4][0],
    y = -p[0][1];
  assert.ok(Math.abs(p[5][0] / x - 0.3) < 1e-10);
  assert.ok(Math.abs(p[2][1] / y + 14 / 44) < 1e-10);
});
test('mark stays centered', () => {
  for (const p of [markPoints(), outroPoints()])
    for (const [x, y] of p)
      assert.ok(p.some(([a, b]) => Math.abs(x + a) < 1e-10 && Math.abs(y + b) < 1e-10));
});
