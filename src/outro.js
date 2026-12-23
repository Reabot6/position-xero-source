import { word } from './art.js';

export function initOutro() {
  const canvas = document.querySelector('.outro-art');
  const ctx = canvas.getContext('2d');
  const svg = new DOMParser().parseFromString(word, 'image/svg+xml');
  const paths = [...svg.querySelectorAll('path')].map((p) => ({
    shape: new Path2D(p.getAttribute('d')),
    rule: p.getAttribute('fill-rule') || 'nonzero',
  }));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false, entered = 0, frame = 0;
  function draw(time) {
    if (!visible) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
      canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0,0,w,h);
    const p = reduced.matches ? 1 : Math.min(1, (time-entered)/1800);
    const center = w < 768 ? .5 : .62;
    const size = w * (w < 768 ? .82 : .62);
    ctx.strokeStyle = 'rgba(154,175,181,.28)';
    for (let i=0; i<12; i++) {
      const x = w * i / 11;
      ctx.beginPath(); ctx.moveTo(x,h*.37); ctx.lineTo(x,h*.57); ctx.stroke();
    }
    ctx.save();
    ctx.translate(w*center-size/2, h*.47-size*180/800/2);
    ctx.scale(size/800, size/800);
    ctx.beginPath(); ctx.rect(0, -5, 800*p, 190); ctx.clip();
    ctx.fillStyle = '#eef1f3';
    for (const {shape, rule} of paths) ctx.fill(shape, rule);
    ctx.restore();
    if (p < 1) frame = requestAnimationFrame(draw);
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cancelAnimationFrame(frame);
    if (visible) { entered = performance.now(); frame = requestAnimationFrame(draw); }
  });
  observer.observe(canvas);
  window.addEventListener('resize', () => { if (visible) { entered = performance.now() - 1800; draw(performance.now()); } });
}
