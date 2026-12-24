// Independent, elapsed-time-driven rotation for the intact X.
// Positive yaw turns the front normal toward screen-right (+X).
export const IDLE_YAW_SPEED = 0.48;
const TAU = Math.PI * 2;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const smooth = (t) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
const approach = (a, b, rate, dt) => a + (b - a) * -Math.expm1(-rate * dt);

export class PrismMotion {
  constructor({ reducedMotion = false } = {}) {
    this.reducedMotion = reducedMotion;
    this.yaw = 0;
    this.pitch = 0;
    this.yawSpeed = reducedMotion ? 0 : IDLE_YAW_SPEED;
    this.yawKick = 0;
    this.pitchKick = 0;
    this.pointer = null;
    this.quiet = Infinity;
    this.alignment = null;
    this.lock = 0;
  }
  resetPointer() {
    this.pointer = null;
    this.quiet = Infinity;
  }
  pointerMove(x, y, seconds) {
    if (![x, y, seconds].every(Number.isFinite)) return;
    const previous = this.pointer;
    this.pointer = { x, y, seconds };
    if (this.reducedMotion || !previous) return;
    const elapsed = seconds - previous.seconds;
    if (elapsed > 0.3 || elapsed < 0) return;
    const dt = clamp(elapsed, 1 / 120, 0.12);
    const dx = x - previous.x,
      dy = y - previous.y;
    if (Math.hypot(dx, dy) < 0.0005) return;
    // Keep the whole viewport responsive, with stronger control near the X.
    const weight = 0.4 + 0.6 * (1 - clamp(Math.hypot(x, y) / 1.4, 0, 1));
    this.yawKick = clamp((dx / dt) * weight * 0.8, -4.5, 4.5);
    this.pitchKick = clamp((-dy / dt) * weight * 0.55, -2.8, 2.8);
    this.quiet = 0;
  }
  update(delta, dive = 0) {
    const dt = clamp(Number.isFinite(delta) ? delta : 0, 0, 0.1);
    if (this.reducedMotion) return { yaw: 0, pitch: 0 };
    this.quiet += dt;
    if (this.quiet > 0.12) {
      this.yawKick *= Math.exp(-4.5 * dt);
      this.pitchKick *= Math.exp(-4.5 * dt);
    }
    // The light-plane transition needs an aligned cut. It is the only
    // authored override; ordinary scroll does not alter idle direction.
    const lock = smooth(dive / 0.32);
    const prevLock = this.lock;
    this.lock = lock;
    if (lock > 0 && this.alignment === null) {
      // Never wind the idle X backwards to align the cinematic cut.
      this.alignment = Math.ceil(this.yaw / TAU) * TAU;
    }
    if (lock === 0) this.alignment = null;
    const targetSpeed = this.quiet <= 0.12 ? this.yawKick : IDLE_YAW_SPEED + this.yawKick;
    this.yawSpeed = approach(this.yawSpeed, lock > 0 ? IDLE_YAW_SPEED : targetSpeed, 10, dt);
    if (this.alignment === null) {
      this.yaw += this.yawSpeed * dt;
    } else {
      // Advance to the next forward face-on angle as the cut opens.
      // Keep the advanced angle when the user reverses the scroll.
      const distance = Math.max(0, this.alignment - this.yaw);
      const fraction = clamp((lock - prevLock) / Math.max(1 - prevLock, 1e-6), 0, 1);
      this.yaw += Math.min(
        distance,
        Math.max(distance * fraction, IDLE_YAW_SPEED * dt * (1 - lock)),
      );
    }
    this.pitch = clamp(
      approach(this.pitch, 0, 2.2, dt) + this.pitchKick * dt * (1 - lock),
      -0.85,
      0.85,
    );
    if (lock === 0 && Math.abs(this.yaw) > TAU * 16) this.yaw %= TAU;
    return { yaw: this.yaw, pitch: this.pitch * (1 - lock) };
  }
}
