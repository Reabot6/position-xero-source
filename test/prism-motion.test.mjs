import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PrismMotion, IDLE_YAW_SPEED } from '../src/gl/prism-motion.js';
const step = (m, seconds, hz = 60, dive = 0) => {
  let p;
  for (let i = 0; i < Math.round(seconds * hz); i++) p = m.update(1 / hz, dive);
  return p;
};
test('idle X turns right continuously through a complete revolution', () => {
  const m = new PrismMotion();
  let last = 0;
  for (let i = 0; i < 900; i++) {
    const p = m.update(1 / 60);
    assert.ok(p.yaw > last);
    last = p.yaw;
  }
  assert.ok(last > 2 * Math.PI);
  assert.ok(Math.abs(last - 15 * IDLE_YAW_SPEED) < 1e-9);
});
test('left flick temporarily reverses rotation and then resumes right', () => {
  const m = new PrismMotion();
  step(m, 1);
  m.pointerMove(0.6, 0, 1);
  m.pointerMove(-0.5, 0, 1.03);
  step(m, 0.1);
  assert.ok(m.yawSpeed < 0);
  step(m, 3);
  assert.ok(Math.abs(m.yawSpeed - IDLE_YAW_SPEED) < 0.001);
  const a = m.yaw;
  step(m, 0.5);
  assert.ok(m.yaw > a);
});
test('right flick accelerates and vertical flick adds pitch', () => {
  const m = new PrismMotion();
  m.pointerMove(-0.5, -0.5, 1);
  m.pointerMove(0.5, 0.5, 1.05);
  const p = step(m, 0.1);
  assert.ok(m.yawSpeed > IDLE_YAW_SPEED);
  assert.ok(Math.abs(p.pitch) > 0.01);
  assert.ok(Math.abs(step(m, 4).pitch) < 0.001);
});
test('steady rotation is independent of frame rate', () => {
  const a = step(new PrismMotion(), 5, 30),
    b = step(new PrismMotion(), 5, 120);
  assert.ok(Math.abs(a.yaw - b.yaw) < 1e-9);
});
test('cinematic cut aligns face-on, then releases idle rotation', () => {
  const m = new PrismMotion();
  step(m, 4);
  const p = step(m, 0.4, 60, 0.4);
  assert.ok(Math.abs(Math.sin(p.yaw)) < 1e-9);
  assert.equal(p.pitch, 0);
  step(m, 1, 60, 0);
  const a = m.yaw;
  assert.ok(step(m, 1).yaw > a);
});
test('reduced motion keeps the X still', () => {
  const m = new PrismMotion({ reducedMotion: true });
  m.pointerMove(0, 0, 0);
  m.pointerMove(1, 1, 0.05);
  assert.deepEqual(step(m, 5), { yaw: 0, pitch: 0 });
});
test('a pointer re-entry does not inject a stale jump', () => {
  const m = new PrismMotion();
  m.pointerMove(-1, -1, 0);
  m.resetPointer();
  m.pointerMove(1, 1, 1);
  assert.equal(m.yawKick, 0);
  assert.equal(m.pitchKick, 0);
});
test('forward cinematic alignment never rewinds on reverse scroll', () => {
  const m = new PrismMotion();
  step(m, 4);
  let a = m.yaw;
  for (const d of [0.03, 0.06, 0.12, 0.21, 0.32, 0.7, 0.5, 0.2, 0.1, 0]) {
    const p = m.update(1 / 60, d);
    assert.ok(p.yaw >= a);
    a = p.yaw;
  }
  assert.ok(step(m, 1).yaw > a);
});
