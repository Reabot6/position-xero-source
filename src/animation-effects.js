import * as THREE from 'three';
import { gsap, ScrollTrigger } from './scroll.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function cubicBezier(x1, y1, x2, y2) {
  return (x) => {
    let t = x;
    for (let i = 0; i < 5; i++) {
      const f = 3 * t * (1 - t) ** 2 * x1 + 3 * t * t * (1 - t) * x2 + t ** 3 - x,
        d = 3 * (1 - t) ** 2 * x1 + 6 * t * (1 - t) * (x2 - x1) + 3 * t * t * (1 - x2);
      if (Math.abs(d) < 1e-6) break;
      t = clamp(t - f / d);
    }
    return 3 * t * (1 - t) ** 2 * y1 + 3 * t * t * (1 - t) * y2 + t ** 3;
  };
}
const logoEase = cubicBezier(0.53, 0.25, 0.3, 0.99);
const LINE = 'Web development & SEO for service businesses.';
const SCRAMBLE = ['X', 'E', 'R', 'O'];
const TOP = 0.2625,
  L = { x: 0.2937, y: 0.6194 },
  R = { x: 0.7063, y: 0.6194 };

/* =====================================================================
   Loader: construction guides draw in with real load progress, the X is
   then traced along its outline, and the canvas itself is handed to the
   WebGL final pass, which ripples it open into the scene.
   ===================================================================== */
export class Loader {
  constructor() {
    this.el = document.getElementById('loading');
    this.canvas = document.getElementById('loading-canvas');
    this.text = document.getElementById('loading-text');
    this.g = this.canvas.getContext('2d');
    this.real = 0;
    this.shown = 0;
    this.guides = 0;
    this.logoT = -1;
    this.t0 = performance.now();
    this.done = false;
    this.finished = new Promise((r) => {
      this.resolve = r;
    });
    this.resize();
    addEventListener('resize', (this.onResize = () => this.resize()));
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.raf = requestAnimationFrame(this.tick);
    setTimeout(() => this.scramble(), 80);
  }
  setProgress(p) {
    this.real = Math.max(this.real, Math.min(1, p));
  }
  resize() {
    const d = Math.min(devicePixelRatio, 2);
    this.canvas.width = this.canvas.clientWidth * d;
    this.canvas.height = this.canvas.clientHeight * d;
  }
  scramble() {
    this.text.textContent = '';
    const chars = [...LINE].map((ch, i) => {
      const s = document.createElement('span');
      s.className = 'loading__char';
      if (ch === ' ') {
        s.innerHTML = '&nbsp;';
        s.style.opacity = 0;
      } else {
        s.textContent = SCRAMBLE[(Math.random() * 4) | 0];
        s.style.opacity = 0.3;
      }
      this.text.appendChild(s);
      return { ch, s, at: 120 + i * 14, ok: ch === ' ' };
    });
    const t0 = performance.now();
    const iv = setInterval(() => {
      let all = true;
      const dt = performance.now() - t0;
      for (const c of chars) {
        if (c.ok) continue;
        if (dt >= c.at) {
          c.s.textContent = c.ch;
          c.s.style.opacity = 1;
          c.ok = true;
        } else {
          c.s.textContent = SCRAMBLE[(Math.random() * 4) | 0];
          all = false;
        }
      }
      if (all) clearInterval(iv);
    }, 32);
  }
  draw() {
    const g = this.g,
      W = this.canvas.width,
      H = this.canvas.height;
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    const S = Math.min(W, H) * 1.25,
      ox = (W - S) / 2,
      oy = (H - S) / 2,
      P = (p) => ({ x: ox + p.x * S, y: oy + p.y * S });
    const k = this.guides,
      seg = (a, b) => clamp((k - a) / (b - a));
    const tl = P({ x: L.x, y: TOP }),
      tr = P({ x: R.x, y: TOP }),
      bl = P(L),
      br = P(R),
      cx = ox + 0.5 * S,
      cy = oy + ((TOP + L.y) / 2) * S + S * 0.02;
    g.lineWidth = Math.max(1, S / 2304);
    const dim = 'rgba(84,84,84,.9)',
      mid = 'rgba(145,145,145,.9)';
    const line = (x1, y1, x2, y2, t, col = mid, dash = null) => {
      if (t <= 0) return;
      g.save();
      if (dash) g.setLineDash(dash);
      g.strokeStyle = col;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t);
      g.stroke();
      g.restore();
    };
    const a = seg(0, 0.11);
    line(cx, oy + S * 0.26, cx, oy + S * 0.74, a, dim, [4, 4]);
    for (const x of [L.x, R.x])
      line(ox + x * S, oy + S * 0.2, ox + x * S, oy + S * 0.78, a, dim, [4, 4]);
    const h = seg(0.045, 0.33);
    [TOP, 0.3837, 0.441, 0.4983, L.y, 0.629].forEach((y, i) => {
      const yy = oy + y * S,
        dir = i % 2 ? 1 : -1;
      line(
        dir > 0 ? ox - S * 0.1 : ox + S * 1.1,
        yy,
        dir > 0 ? ox + S * 1.1 : ox - S * 0.1,
        yy,
        h,
        i ? dim : mid,
      );
    });
    const arc = (r, t, w = 1) => {
      if (t <= 0) return;
      g.save();
      g.strokeStyle = dim;
      g.setLineDash([4, 4]);
      g.lineWidth = Math.max(1, S / (w === 1 ? 2304 : 1600));
      g.beginPath();
      g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2);
      g.stroke();
      g.restore();
    };
    arc(S * 0.2386, seg(0.045, 0.44));
    for (const d of [
      { a: tl, b: br, t: seg(0.24, 0.44) },
      { a: tr, b: bl, t: seg(0.1, 0.27) },
    ]) {
      // triple diagonals = the X
      const dx = d.b.x - d.a.x,
        dy = d.b.y - d.a.y,
        len = Math.hypot(dx, dy) || 1,
        nx = -dy / len,
        ny = dx / len;
      for (let i = -1; i <= 1; i++) {
        const o = i * S * 0.008;
        line(
          d.a.x - dx * 1.9 + nx * o,
          d.a.y - dy * 1.9 + ny * o,
          d.b.x + dx * 1.9 + nx * o,
          d.b.y + dy * 1.9 + ny * o,
          d.t,
        );
      }
    }
    arc(S * 0.1186, seg(0.17, 0.44), 2);
    const q = seg(0.19, 0.41);
    line(cx - S * 0.24, cy - S * 0.24, cx + S * 0.24, cy + S * 0.24, q, dim, [4, 4]);
    line(cx + S * 0.24, cy - S * 0.24, cx - S * 0.24, cy + S * 0.24, q, dim, [4, 4]);
    if (this.logoT >= 0) this.logo(S, ox, oy, logoEase(Math.min(1, this.logoT)));
    const f = W * 0.1;
    let lg = g.createLinearGradient(0, 0, f, 0);
    lg.addColorStop(0, '#000');
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = lg;
    g.fillRect(0, 0, f, H);
    lg = g.createLinearGradient(W, 0, W - f, 0);
    lg.addColorStop(0, '#000');
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = lg;
    g.fillRect(W - f, 0, f, H);
  }
  logo(S, ox, oy, t) {
    // trace the X outline by arc length, then its centre bar
    const w = R.x - L.x,
      h = w * 0.8687,
      cx = 0.5,
      cy = 0.441,
      hx = 0.34 * w,
      hy = 0.34 * h,
      tx = w / 2,
      ty = h / 2;
    const a = (tx - hx) / (2 * tx - hx),
      my = ty - a * (2 * ty - hy),
      b = (ty - hy) / (2 * ty - hy),
      mx = tx - b * (2 * tx - hx);
    const p = (x, y) => [cx + x, cy - y];
    const outline = [
      p(-tx, ty),
      p(-tx + hx, ty),
      p(0, my),
      p(tx - hx, ty),
      p(tx, ty),
      p(tx, ty - hy),
      p(mx, 0),
      p(tx, -ty + hy),
      p(tx, -ty),
      p(tx - hx, -ty),
      p(0, -my),
      p(-tx + hx, -ty),
      p(-tx, -ty),
      p(-tx, -ty + hy),
      p(-mx, 0),
      p(-tx, ty - hy),
      p(-tx, ty),
    ];
    const trace = (pts, k) => {
      const lens = [];
      let tot = 0;
      for (let i = 1; i < pts.length; i++) {
        const l = Math.hypot((pts[i][0] - pts[i - 1][0]) * S, (pts[i][1] - pts[i - 1][1]) * S);
        lens.push(l);
        tot += l;
      }
      let left = tot * k;
      this.g.beginPath();
      this.g.moveTo(ox + pts[0][0] * S, oy + pts[0][1] * S);
      for (let i = 1; i < pts.length && left > 0; i++) {
        const f = Math.min(1, left / lens[i - 1]);
        this.g.lineTo(
          ox + (pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f) * S,
          oy + (pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f) * S,
        );
        left -= lens[i - 1];
      }
      this.g.stroke();
    };
    this.g.save();
    this.g.strokeStyle = '#bbb';
    this.g.lineWidth = Math.max(1.4, S / 1150);
    trace(outline, t);
    trace([p(-mx * 0.55, 0), p(mx * 0.55, 0)], Math.max(0, (t - 0.25) / 0.75));
    this.g.restore();
  }
  tick = (now) => {
    if (this.done) return;
    this.raf = requestAnimationFrame(this.tick);
    const sec = (now - this.t0) / 1000,
      cap = Math.min(1, sec / 0.25);
    this.shown = Math.min(this.real, cap);
    this.guides += (this.shown - this.guides) * 0.3;
    if (
      this.logoT < 0 &&
      this.real >= 0.999 &&
      cap >= 0.999 &&
      Math.abs(this.shown - this.guides) < 0.01
    ) {
      this.logoStart = now;
      this.logoT = 0;
    }
    if (this.logoT >= 0 && this.logoT < 1) {
      this.logoT = (now - this.logoStart) / 400;
      if (this.logoT >= 1) {
        this.logoT = 1;
        setTimeout(() => this.resolve(), 120);
      }
    }
    this.draw();
    this.texture.needsUpdate = true;
  };
  hide() {
    // the GL final pass already shows this canvas, so the DOM copy can go at once
    this.done = true;
    cancelAnimationFrame(this.raf);
    this.draw();
    this.texture.needsUpdate = true;
    this.el.dataset.done = 'true';
    removeEventListener('resize', this.onResize);
    return new Promise((r) => setTimeout(r, 50));
  }
}

/* =====================================================================
   Footer outro: the wordmark is drawn from its vector paths, with the
   construction grid and letter reveal timed to the final scroll section.
   ===================================================================== */
const OUTRO_WORD = [
  {
    d: 'M0 0h64l32 31 32-31h64v61l-30 29 30 29v61h-64l-32-31-32 31H0v-61l30-29L0 61z',
    left: 0,
    right: 192,
    rule: 'nonzero',
  },
  { d: 'M226 0h166v38H271v31h112v39H271v32h121v40H226z', left: 226, right: 392, rule: 'nonzero' },
  {
    d: 'M425 0h132q38 0 38 38v39q0 29-36 33l38 70h-53l-35-67h-39v67h-45zm45 38v38h74q7 0 7-8V46q0-8-8-8z',
    left: 425,
    right: 597,
    rule: 'evenodd',
  },
  { d: 'M626 0h174v180H626zm43 39v102h88V39z', left: 626, right: 800, rule: 'evenodd' },
].map((letter) => ({ ...letter, shape: new Path2D(letter.d) }));
const OUTRO_GUIDES = [
  ...OUTRO_WORD.flatMap(({ left, right }) => [
    [
      [left, -24],
      [left, 204],
    ],
    [
      [right, -24],
      [right, 204],
    ],
    [
      [left - 14, 0],
      [right + 14, 0],
    ],
    [
      [left - 14, 180],
      [right + 14, 180],
    ],
    [
      [left, 90],
      [right, 90],
    ],
  ]),
  [
    [-30, 39],
    [830, 39],
  ],
  [
    [-30, 141],
    [830, 141],
  ],
];
export class Outro {
  constructor() {
    this.wrap = document.getElementById('outro');
    this.glow = document.getElementById('outro-glow');
    this.c = document.getElementById('outro-canvas');
    this.mark = document.getElementById('outro-mark');
    this.g = this.c.getContext('2d');
    this.gg = this.glow.getContext('2d');
    this.t = 0;
    this.played = false;
    this.gv = 0;
    this.gt = 0;
    if (this.mark) this.mark.hidden = true;
    this.blobs = Array.from({ length: 7 }, (_, i) => ({
      x: 0.2 + Math.random() * 0.6,
      y: 0.25 + Math.random() * 0.5,
      r: 0.18 + Math.random() * 0.22,
      hue: i % 2 ? 189 : 24,
      ph: Math.random() * 6.28,
    }));
    this.resize();
    addEventListener('resize', () => this.resize());
    ScrollTrigger.create({
      trigger: this.wrap,
      start: 'top bottom',
      end: '300px bottom',
      onUpdate: (s) => {
        if (s.progress >= 1 && !this.played) this.play();
      },
      onLeave: () => {
        if (!this.played) this.play();
      },
      onLeaveBack: () => this.reverse(),
    });
    requestAnimationFrame(this.tick);
  }
  resize() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    for (const c of [this.c, this.glow]) {
      c.width = Math.max(2, c.clientWidth * d);
      c.height = Math.max(2, c.clientHeight * d);
    }
  }
  play() {
    this.played = true;
    this.gt = 1;
    this.t0 = performance.now();
  }
  reverse() {
    this.played = false;
    this.t = 0;
    this.t0 = null;
    this.gt = 0;
  }
  tick = (now) => {
    requestAnimationFrame(this.tick);
    const r = this.wrap.getBoundingClientRect();
    if (r.top > innerHeight * 1.5 || r.bottom < -innerHeight * 0.5) return;
    this.gv += (this.gt - this.gv) * 0.04;
    this.drawGlow(now / 1000);
    if (this.t0) this.t = Math.min(1, (now - this.t0) / 2600);
    this.drawBuild();
  };
  drawGlow(t) {
    const g = this.gg,
      W = this.glow.width,
      H = this.glow.height;
    g.clearRect(0, 0, W, H);
    if (this.gv < 0.01) return;
    g.save();
    g.globalAlpha = this.gv;
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    for (const b of this.blobs) {
      const x = (b.x + Math.sin(t * 0.23 + b.ph) * 0.06) * W,
        y = (b.y + Math.cos(t * 0.19 + b.ph * 1.7) * 0.05) * H,
        rr = b.r * Math.min(W, H) * (1 + Math.sin(t * 0.31 + b.ph) * 0.15);
      const rg = g.createRadialGradient(x, y, 0, x, y, rr);
      rg.addColorStop(0, `hsla(${b.hue},85%,42%,${0.26 * this.gv})`);
      rg.addColorStop(1, 'hsla(196,90%,18%,0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(x, y, rr, 0, 6.29);
      g.fill();
    }
    const v = g.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.1,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.7,
    );
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,.9)');
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    g.restore();
  }
  drawBuild() {
    const g = this.g,
      px = this.c.width / (this.c.clientWidth || 1),
      w = this.c.clientWidth || innerWidth,
      h = this.c.clientHeight || innerHeight;
    g.setTransform(px, 0, 0, px, 0, 0);
    g.clearRect(0, 0, w, h);
    const t = this.t;
    if (t <= 0) return;
    const s = (a, b) => clamp((t - a) / (b - a));
    const guideT = s(0, 0.46),
      center = w < 768 ? 0.5 : 0.64,
      size = w * (w < 768 ? 0.82 : 0.58);
    const x = w * center - size / 2,
      y = h * 0.47 - (size * 180) / 800 / 2,
      scale = size / 800;
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.save();
    g.globalAlpha = 0.72 * guideT;
    g.strokeStyle = 'rgba(190,210,218,.55)';
    g.lineWidth = 1.3;
    g.beginPath();
    g.rect(-35, -30, 870 * guideT, 240);
    g.clip();
    for (const [[x1, y1], [x2, y2]] of OUTRO_GUIDES) {
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
    }
    g.setLineDash([3, 5]);
    g.beginPath();
    g.arc(80, 90, 112, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.restore();
    OUTRO_WORD.forEach(({ shape, left, right, rule }, index) => {
      const outline = s(0.12 + index * 0.055, 0.36 + index * 0.055);
      const fill = s(0.48 + index * 0.075, 0.76 + index * 0.075);
      if (outline > 0) {
        g.save();
        g.beginPath();
        g.rect(left - 2, -3, (right - left + 4) * outline, 186);
        g.clip();
        g.strokeStyle = 'rgba(225,237,241,.85)';
        g.lineWidth = 1.5;
        g.stroke(shape);
        g.restore();
      }
      if (fill > 0) {
        g.save();
        g.beginPath();
        g.rect(left - 2, -3, (right - left + 4) * fill, 186);
        g.clip();
        g.fillStyle = '#eef1f3';
        g.fill(shape, rule);
        g.restore();
      }
    });
    g.restore();
  }
}
