export function initLoading() {
  const overlay = document.createElement('div');
  overlay.className = 'loading-screen';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = '<canvas></canvas><span>Web development &amp; SEO for service businesses.</span>';
  document.body.append(overlay);
  document.body.classList.add('is-loading');
  const canvas = overlay.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const caption = overlay.querySelector('span');
  const captionText = caption.textContent;
  const start = performance.now();
  let frame;
  let ready = false;
  let done = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw(time) {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
      canvas.width = Math.round(w*dpr);
      canvas.height = Math.round(h*dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    const p = Math.min(1, (time - start) / 1100);
    const size = Math.min(w,h) * 1.25, left = (w-size)/2, top = (h-size)/2;
    ctx.strokeStyle = '#45494a';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 12; i++) {
      const q = Math.min(1, Math.max(0, p * 1.5 - i / 24));
      const x = left + size * i / 12;
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top + size*q); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(left, top + size*i/12); ctx.lineTo(left + size*q, top + size*i/12); ctx.stroke();
    }
    ctx.strokeStyle = '#929697';
    const x = w/2, y = h/2;
    ctx.beginPath(); ctx.arc(x,y,size*.205,0,Math.PI*2*p); ctx.stroke();
    for (const sign of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x-size*.21,y-sign*size*.21);
      ctx.lineTo(x-size*.21+size*.42*p,y-sign*size*.21+sign*size*.42*p); ctx.stroke();
    }
    const reach = Math.max(w, h) * .65 * p;
    ctx.strokeStyle = '#737778';
    for (const sign of [-1, 1]) {
      for (const offset of [-4, 0, 4]) {
        ctx.beginPath();
        ctx.moveTo(x - reach + offset, y - sign * reach);
        ctx.lineTo(x + reach + offset, y + sign * reach);
        ctx.stroke();
      }
    }
    ctx.setLineDash([3, 4]);
    for (const radius of [size * .13, size * .26]) {
      ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2 * p); ctx.stroke();
    }
    ctx.setLineDash([]);
    const revealed = Math.floor(captionText.length * Math.min(1, (time - start) / 1600));
    const alphabet = 'XERO0123456789';
    caption.textContent = [...captionText].map((letter, index) => index < revealed || letter === ' '
      ? letter : alphabet[(index * 7 + Math.floor(time / 70)) % alphabet.length]).join('');
    if (!done && (ready && time-start > 1200 || time-start > 8000)) {
      done = true;
      overlay.classList.add('is-leaving');
      document.body.classList.remove('is-loading');
      setTimeout(() => overlay.remove(), 500);
    }
    if (!done) frame = requestAnimationFrame(draw);
  }
  document.addEventListener('stage-ready', () => { ready = true; }, { once: true });
  if (reduced) {
    document.body.classList.remove('is-loading');
    overlay.remove();
  } else frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}
