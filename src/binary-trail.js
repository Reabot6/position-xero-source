// A short, fading binary wake on the light sections.
export function initBinaryTrail() {
  const canvas = document.createElement('canvas');
  canvas.className = 'binary-trail';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const points = [];
  let frame = 0;
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function draw(time) {
    frame = 0;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (!document.body.classList.contains('is-light') || reduced.matches) {
      points.length = 0;
      return;
    }
    while (points.length && time - points[0].time > 650) points.shift();
    for (const point of points) {
      const alpha = Math.max(0, 1 - (time - point.time) / 650);
      ctx.font = '10px monospace';
      ctx.fillStyle = `rgba(37, 104, 111, ${alpha * .38})`;
      ctx.fillText(point.bit, point.x, point.y);
    }
    if (points.length) frame = requestAnimationFrame(draw);
  }
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || reduced.matches || !document.body.classList.contains('is-light')) return;
    const last = points.at(-1);
    if (!last || Math.hypot(event.clientX - last.x, event.clientY - last.y) > 8) {
      points.push({ x: event.clientX, y: event.clientY, time: performance.now(), bit: Math.random() > .5 ? '1' : '0' });
      if (points.length > 64) points.shift();
    }
    if (!frame) frame = requestAnimationFrame(draw);
  }, { passive: true });
  window.addEventListener('resize', resize);
  resize();
}
