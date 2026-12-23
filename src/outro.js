import { word } from './art.js';

export function initOutro() {
  const canvas = document.querySelector('.outro-art');
  const ctx = canvas.getContext('2d');
  const svg = new DOMParser().parseFromString(word, 'image/svg+xml');
  const paths = [...svg.querySelectorAll('path')].map((p) => ({
    shape: new Path2D(p.getAttribute('d')),
    rule: p.getAttribute('fill-rule') || 'nonzero',
  }));
  const letters = [[0, 160], [226, 392], [425, 597], [626, 800]];
  const guides = [
    ...letters.flatMap(([left, right]) => [
      [[left, -24], [left, 204]], [[right, -24], [right, 204]],
      [[left - 14, 0], [right + 14, 0]], [[left - 14, 180], [right + 14, 180]],
      [[left, 90], [right, 90]],
    ]),
    [[-30, 39], [830, 39]], [[-30, 141], [830, 141]],
  ];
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
    const p = reduced.matches ? 1 : Math.min(1, Math.max(0, (time-entered)/2600));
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
    const construction = Math.min(1, p / .46);
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = 'rgba(190, 210, 218, .55)';
    ctx.save();
    ctx.beginPath(); ctx.rect(-35, -30, 870 * construction, 240); ctx.clip();
    for (const [[x1,y1],[x2,y2]] of guides) {
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    }
    ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.arc(80,90,112,0,Math.PI*2); ctx.stroke();
    ctx.restore();
    paths.forEach(({shape, rule}, index) => {
      const outline = Math.min(1, Math.max(0, (p - .12 - index * .055) / .24));
      const fill = Math.min(1, Math.max(0, (p - .48 - index * .075) / .28));
      const [left, right] = letters[index];
      ctx.save();
      ctx.beginPath(); ctx.rect(left-2,-3,(right-left+4)*outline,186); ctx.clip();
      ctx.strokeStyle = 'rgba(225, 237, 241, .8)';
      ctx.lineWidth = 1.5;
      ctx.stroke(shape);
      ctx.restore();
      if (fill > 0) {
        ctx.save();
        ctx.beginPath(); ctx.rect(left-2,-3,(right-left+4)*fill,186); ctx.clip();
        ctx.fillStyle = '#eef1f3';
        ctx.fill(shape, rule);
        ctx.restore();
      }
    });
    ctx.restore();
    if (p < 1) frame = requestAnimationFrame(draw);
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cancelAnimationFrame(frame);
    if (visible) { entered = performance.now(); frame = requestAnimationFrame(draw); }
  });
  observer.observe(canvas);
  window.addEventListener('resize', () => { if (visible) { entered = performance.now() - 2600; draw(performance.now()); } });
}
