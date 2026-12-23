export function initCursor() {
  const fine = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  if (!fine.matches) return;
  const cursor = document.createElement('div');
  cursor.className = 'site-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  document.body.append(cursor);
  let x = -100, y = -100, cx = x, cy = y, frame = 0;
  function draw() {
    cx += (x - cx) * .28;
    cy += (y - cy) * .28;
    cursor.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
    frame = Math.abs(x-cx) + Math.abs(y-cy) > .2 ? requestAnimationFrame(draw) : 0;
  }
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    x = event.clientX; y = event.clientY;
    document.body.classList.add('pointer-active');
    cursor.classList.toggle('over-link', !!event.target.closest('a, button'));
    cursor.classList.toggle('over-input', !!event.target.closest('input, textarea, select'));
    if (!frame) frame = requestAnimationFrame(draw);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    document.body.classList.remove('pointer-active');
  });
}
