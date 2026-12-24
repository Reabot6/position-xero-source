import * as THREE from 'three';
import { TargetPass, GLSL_SIMPLEX } from './util.js';

const IMG = 'https://www.positionxero.com/img/works/';

/* ------------------------------------------------------------------ animated flow noise (RGBA) */
export function createNoise(renderer) {
  return new TargetPass(renderer, {
    width: 64,
    height: 64,
    fragmentShader: /* glsl */ `
      ${GLSL_SIMPLEX}
      uniform float uTime; uniform float uAspect; varying vec2 vUv;
      void main(){
        float t = uTime * .1;
        vec2 p = vUv * vec2(uAspect, 1.) - .5;
        float wx = snoise(vec3(p * .5 + 31.7, t));
        float wy = snoise(vec3(p * .5 + 77.1, t + 9.));
        vec2 w = p * .6 + vec2(wx, wy) * .7;
        vec4 c = vec4(snoise(vec3(w + 1., t)), snoise(vec3(w + 2., t + 1.)), snoise(vec3(w + 3., t + 2.)),
                      snoise(vec3(p + wx, uTime * .005 + 3.)));   // slow channel = zebra source
        gl_FragColor = c * .5 + .5;
      }`,
  });
}

/* ------------------------------------------------------------------ pointer velocity field (ping-pong) */
export class PointerField {
  constructor(renderer) {
    const frag = /* glsl */ `
      uniform sampler2D uPrev; uniform vec2 uPointer; uniform vec2 uVel; uniform float uAspect; varying vec2 vUv;
      void main(){
        vec4 prev = texture2D(uPrev, vUv) * .965;
        vec2 d = vUv - uPointer; d.x *= uAspect;
        float splat = exp(-dot(d, d) * 70.);
        gl_FragColor = vec4(prev.xy + uVel * splat * 6., 0., 1.);
      }`;
    const u = {
      uPrev: { value: null },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uVel: { value: new THREE.Vector2() },
      uAspect: { value: 1 },
    };
    this.a = new TargetPass(renderer, {
      width: 128,
      height: 128,
      fragmentShader: frag,
      uniforms: u,
      wrap: THREE.ClampToEdgeWrapping,
    });
    this.b = new TargetPass(renderer, {
      width: 128,
      height: 128,
      fragmentShader: frag,
      uniforms: u,
      wrap: THREE.ClampToEdgeWrapping,
    });
    this.u = u;
    this.flip = false;
    this.p = new THREE.Vector2(0.5, 0.5);
    this.last = new THREE.Vector2(0.5, 0.5);
  }
  get texture() {
    return (this.flip ? this.a : this.b).texture;
  }
  set(x, y) {
    this.p.set(x, y);
  }
  update() {
    this.u.uPointer.value.copy(this.p);
    this.u.uVel.value.set(this.p.x - this.last.x, this.p.y - this.last.y);
    this.last.copy(this.p);
    const src = this.flip ? this.a : this.b,
      dst = this.flip ? this.b : this.a;
    this.u.uPrev.value = src.texture;
    dst.render();
    this.flip = !this.flip;
  }
}

/* ------------------------------------------------------------------ procedural studio cube map */
const F = 512;
function face(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = F;
  const g = c.getContext('2d');
  draw(g);
  const img = g.getImageData(0, 0, F, F); // film grain so reflections never band
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 8;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  return c;
}
const flat = (g, v) => {
  g.fillStyle = `rgb(${v},${v},${v})`;
  g.fillRect(0, 0, F, F);
};
const vgrad = (g, a, b) => {
  const l = g.createLinearGradient(0, 0, 0, F);
  l.addColorStop(0, `rgb(${a},${a},${a})`);
  l.addColorStop(1, `rgb(${b},${b},${b})`);
  g.fillStyle = l;
  g.fillRect(0, 0, F, F);
};
function softbox(g, x, y, r, cells = 12) {
  // octagonal gridded softbox
  g.save();
  g.translate(x, y);
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  g.clip();
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, r);
  rg.addColorStop(0, '#fff');
  rg.addColorStop(0.85, '#ebebeb');
  rg.addColorStop(1, '#c8c8c8');
  g.fillStyle = rg;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.strokeStyle = 'rgba(40,40,40,.55)';
  g.lineWidth = Math.max(1, ((r * 2) / cells) * 0.15);
  const s = (r * 2) / cells;
  for (let i = 0; i <= cells; i++) {
    const p = -r + i * s;
    g.beginPath();
    g.moveTo(p, -r);
    g.lineTo(p, r);
    g.stroke();
    g.beginPath();
    g.moveTo(-r, p);
    g.lineTo(r, p);
    g.stroke();
  }
  g.restore();
}
function bulb(g, x, y, r) {
  const rg = g.createRadialGradient(x, y, 0, x, y, r);
  rg.addColorStop(0, '#fff');
  rg.addColorStop(0.4, 'rgba(240,240,240,.9)');
  rg.addColorStop(1, 'rgba(240,240,240,0)');
  g.fillStyle = rg;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}

export function createEnvMap() {
  const faces = [
    face((g) => {
      vgrad(g, 208, 172);
      g.fillStyle = '#181818';
      g.beginPath();
      g.moveTo(F, 0);
      g.lineTo(F * 0.62, 0);
      g.lineTo(F, F * 0.3);
      g.fill();
      bulb(g, F * 0.94, F * 0.48, 18);
      g.fillStyle = '#969696';
      g.fillRect(F * 0.965, 0, F * 0.035, F);
    }),
    face((g) => {
      flat(g, 26);
      g.fillStyle = '#2d2d2d';
      g.fillRect(F * 0.1, F * 0.45, F * 0.1, F * 0.4);
      g.fillStyle = '#3c3c3c';
      g.fillRect(F * 0.3, F * 0.55, F * 0.14, F * 0.3);
      g.fillStyle = '#bebebe';
      g.beginPath();
      g.moveTo(F * 0.35, F);
      g.lineTo(F, F);
      g.lineTo(F, F * 0.86);
      g.fill();
      softbox(g, F * 0.76, F * 0.22, F * 0.19);
    }),
    face((g) => {
      flat(g, 32);
      g.strokeStyle = 'rgba(20,20,20,.6)';
      g.lineWidth = 3;
      for (let l = -F; l < F * 2; l += 42) {
        g.beginPath();
        g.moveTo(l, 0);
        g.lineTo(l + F * 0.5, F);
        g.stroke();
        g.beginPath();
        g.moveTo(l, F);
        g.lineTo(l + F * 0.5, 0);
        g.stroke();
      }
      bulb(g, F * 0.52, F * 0.5, 6);
    }),
    face((g) => {
      vgrad(g, 196, 176);
      g.fillStyle = '#1c1c1c';
      g.beginPath();
      g.moveTo(0, F);
      g.lineTo(0, F * 0.8);
      g.lineTo(F * 0.18, F);
      g.fill();
    }),
    face((g) => {
      vgrad(g, 205, 175);
      g.fillStyle = '#1c1c1c';
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(F * 0.5 + 20, 0);
      g.bezierCurveTo(F * 0.5 - 50, F * 0.35, F * 0.5, F * 0.7, F * 0.5 - 20, F);
      g.lineTo(0, F);
      g.fill();
      softbox(g, F * 0.07, F * 0.3, F * 0.13, 10);
      g.fillStyle = '#cdcdcd';
      g.fillRect(F * 0.38, F * 0.3, F * 0.1, F * 0.42);
      bulb(g, F * 0.27, F * 0.42, 12);
    }),
    face((g) => {
      flat(g, 40);
      const l = g.createLinearGradient(0, 0, F * 0.4, 0);
      l.addColorStop(0, '#c8c8c8');
      l.addColorStop(1, '#a0a0a0');
      g.fillStyle = l;
      g.fillRect(0, 0, F * 0.36, F);
      g.fillStyle = '#b9b9b9';
      g.fillRect(0, F * 0.82, F, F * 0.18);
      g.fillStyle = '#161616';
      g.fillRect(F * 0.62, F * 0.55, F * 0.2, F * 0.3);
      softbox(g, F * 0.52, F * 0.16, F * 0.21);
    }),
  ];
  const cube = new THREE.CubeTexture(faces);
  cube.needsUpdate = true;
  cube.colorSpace = THREE.SRGBColorSpace;
  return cube;
}

/* ------------------------------------------------------------------ blocky display lettering */
function glyph(g, ch, x, y, w, h, s) {
  const R = (a, b, c, d) => g.fillRect(x + a, y + b, c, d);
  const poly = (pts) => {
    g.beginPath();
    pts.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](x + px, y + py));
    g.closePath();
    g.fill();
  };
  switch (ch) {
    case 'E':
      R(0, 0, s, h);
      R(0, 0, w, s);
      R(0, (h - s) / 2, w * 0.82, s);
      R(0, h - s, w, s);
      break;
    case 'R':
      R(0, 0, s, h);
      R(0, 0, w, s);
      R(w - s, 0, s, h * 0.5);
      R(0, h * 0.5 - s / 2, w, s);
      poly([
        [w * 0.45, h * 0.5],
        [w * 0.45 + s, h * 0.5],
        [w, h],
        [w - s, h],
      ]);
      break;
    case 'O':
      R(0, 0, w, s);
      R(0, h - s, w, s);
      R(0, 0, s, h);
      R(w - s, 0, s, h);
      break;
    case 'S':
      R(0, 0, w, s);
      R(0, 0, s, h * 0.5);
      R(0, (h - s) / 2, w, s);
      R(w - s, h * 0.5, s, h * 0.5);
      R(0, h - s, w, s);
      break;
    case 'C':
      R(0, 0, w, s);
      R(0, 0, s, h);
      R(0, h - s, w, s);
      break;
    case 'I':
      R((w - s) / 2, 0, s, h);
      break;
    case 'K':
      R(0, 0, s, h);
      poly([
        [s, h * 0.5],
        [w - s, 0],
        [w, 0],
        [s * 1.6, h * 0.55],
      ]);
      poly([
        [s, h * 0.5],
        [s * 1.6, h * 0.45],
        [w, h],
        [w - s, h],
      ]);
      break;
    case 'V':
      poly([
        [0, 0],
        [s, 0],
        [w / 2 + s / 2, h],
        [w / 2 - s / 2, h],
      ]);
      poly([
        [w - s, 0],
        [w, 0],
        [w / 2 + s / 2, h],
        [w / 2 - s / 2, h],
      ]);
      break;
    case 'W': {
      const c = s * 0.9;
      poly([
        [0, 0],
        [c, 0],
        [w * 0.3, h],
        [w * 0.3 - c, h],
      ]);
      poly([
        [w * 0.3 - c, h],
        [w * 0.3, h],
        [w * 0.5 + c / 2, h * 0.25],
        [w * 0.5 - c / 2, h * 0.25],
      ]);
      poly([
        [w - c, 0],
        [w, 0],
        [w * 0.7, h],
        [w * 0.7 - c, h],
      ]);
      poly([
        [w * 0.7 - c, h],
        [w * 0.7, h],
        [w * 0.5 + c / 2, h * 0.25],
        [w * 0.5 - c / 2, h * 0.25],
      ]);
      break;
    }
    case 'X': {
      const sx = 0.34 * w,
        sy = 0.34 * h,
        hw = w / 2,
        hh = h / 2;
      const a = (hw - sx) / (w - sx),
        ty = hh - a * (h - sy),
        b = (hh - sy) / (h - sy),
        tx = hw - b * (w - sx);
      poly([
        [0, 0],
        [sx, 0],
        [hw, hh - ty],
        [w - sx, 0],
        [w, 0],
        [w, sy],
        [hw + tx, hh],
        [w, h - sy],
        [w, h],
        [w - sx, h],
        [hw, hh + ty],
        [sx, h],
        [0, h],
        [0, h - sy],
        [hw - tx, hh],
        [0, sy],
      ]);
      break;
    }
    default:
      break;
  }
}
const WIDTH = { W: 1.35, I: 0.34, C: 0.92, E: 0.9, O: 1, R: 0.95, K: 1, S: 0.92, V: 1.1, X: 1.1 };
export function blockyWord(word, W, H, size, { stroke = 0.24, gap = 0.16 } = {}) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  const s = size * stroke,
    gp = size * gap;
  let total = -gp;
  for (const ch of word) total += size * (WIDTH[ch] ?? 1) + gp;
  let x = (W - total) / 2;
  const y = (H - size) / 2;
  for (const ch of word) {
    const w = size * (WIDTH[ch] ?? 1);
    glyph(g, ch, x, y, w, size, s);
    x += w + gp;
  }
  return c;
}
const toTex = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
export const wordmarkTexture = () =>
  toTex(blockyWord('XERO', 1204, 250, 190, { stroke: 0.22, gap: 0.2 }));
export const servicesTexture = () =>
  toTex(blockyWord('SERVICES', 1074, 192, 148, { stroke: 0.24, gap: 0.12 }));

/* "WORKS" set in 16 type treatments: a 4x4 atlas the wall tiles behind the work intro */
const STYLES = [
  { f: '700 $ Archivo', tr: 0.03, a: 1 },
  { f: '400 $ "IBM Plex Mono"', tr: 0.26, a: 0.72 },
  { blocky: 1, a: 0.92 },
  { f: '200 $ Inter', tr: 0.16, a: 0.58 },
  { f: '600 $ Archivo', tr: 0.02, a: 0.66, o: 1 },
  { f: '500 $ Inter', tr: 0.34, a: 0.8 },
  { f: '300 $ "IBM Plex Mono"', tr: 0.14, a: 0.52, o: 1 },
  { f: '700 $ Archivo', tr: 0, a: 0.88, sx: 0.6 },
  { f: '400 $ "IBM Plex Mono"', tr: 0.08, a: 0.95 },
  { blocky: 1, a: 0.6 },
  { f: '600 $ Inter', tr: 0.05, a: 0.74, o: 1 },
  { f: '700 $ Archivo', tr: 0.18, a: 0.62, sx: 1.25 },
  { f: '300 $ Inter', tr: 0.42, a: 0.55 },
  { f: '700 $ Archivo', tr: 0.01, a: 0.7, o: 1 },
  { f: '400 $ "IBM Plex Mono"', tr: 0.2, a: 0.85, sx: 0.75 },
  { blocky: 1, a: 0.78 },
];
const CW = 512,
  CH = 176;
function paintAtlas(c) {
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  STYLES.forEach((st, i) => {
    const x = (i % 4) * CW,
      y = Math.floor(i / 4) * CH;
    g.save();
    g.translate(x, y);
    g.globalAlpha = st.a;
    if (st.blocky) {
      g.drawImage(blockyWord('WORKS', CW, CH, CH * 0.52, { stroke: 0.2, gap: 0.16 }), 0, 0);
      g.restore();
      return;
    }
    const px = CH * 0.54;
    g.font = st.f.replace('$', `${Math.round(px)}px`);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if ('letterSpacing' in g) g.letterSpacing = `${st.tr * px}px`;
    g.translate(CW / 2, CH / 2);
    if (st.sx) g.scale(st.sx, 1);
    if (st.o) {
      g.strokeStyle = '#fff';
      g.lineWidth = Math.max(1.5, px * 0.045);
      g.strokeText('WORKS', 0, 0);
    } else {
      g.fillStyle = '#fff';
      g.fillText('WORKS', 0, 0);
    }
    g.restore();
  });
}
export function worksAtlasTexture() {
  const c = document.createElement('canvas');
  c.width = CW * 4;
  c.height = CH * 4;
  paintAtlas(c);
  const t = toTex(c);
  document.fonts?.ready.then(() => {
    paintAtlas(c);
    t.needsUpdate = true;
  });
  return t;
}

/* ------------------------------------------------------------------ project media */
export const WORKS = [
  {
    title: 'COGNEXA',
    sub: 'AI SYSTEMS + AUTOMATION',
    pal: ['#2EE6FF', '#0E5C77', '#05070A'],
    img: 'cognexa.jpg',
  },
  {
    title: 'TINY HOMES SA',
    sub: 'CONFIGURATOR + PAID SEARCH',
    pal: ['#FF6A1F', '#7A2E0C', '#05070A'],
    img: 'kv-01.jpg',
  },
  {
    title: 'OTAKU KULTURE',
    sub: 'ANIME + CAR CULTURE MERCH',
    pal: ['#2EE6FF', '#0E5C77', '#05070A'],
    img: 'otaku-kulture.jpg',
  },
  {
    title: 'CAJEE BOTES',
    sub: 'BOOKINGS + LOCAL SEARCH',
    pal: ['#2EE6FF', '#0E5C77', '#05070A'],
    img: 'cajee-botes.jpg',
  },
  {
    title: 'VITAL SOCKS',
    sub: 'CUSTOM SHOPIFY + SEO',
    pal: ['#2EE6FF', '#0E5C77', '#05070A'],
    img: 'vital-socks.jpg',
  },
  {
    title: 'AUSTEK ENGINEERING',
    sub: 'INDUSTRIAL SITE + LOCAL SEO',
    pal: ['#FF6A1F', '#7A2E0C', '#05070A'],
    img: 'austek-engineering.jpg',
  },
  {
    title: 'PEAK LEADS',
    sub: '3D SITE + SEO',
    pal: ['#2EE6FF', '#0E5C77', '#05070A'],
    img: 'peak-leads.jpg',
  },
];
const SERVICES = [
  {
    title: 'WEB',
    sub: 'SITES + LANDING PAGES',
    pal: ['#FF6A1F', '#7A2E0C', '#05070A'],
    img: 'service-web.jpg',
  },
  {
    title: 'SEARCH',
    sub: 'AI + TRADITIONAL',
    pal: ['#2EE6FF', '#0E5C77', '#05070A'],
    img: 'service-search.jpg',
  },
  {
    title: '',
    sub: '',
    pal: ['#EAF2F5', '#BFE9F5', '#8FD8EE'],
    bright: true,
    img: 'cognexa-reel.jpg',
  },
];
function rng(seed) {
  let s = (seed * 2654435761 + 1013904223) >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
/** Generated art shown until (or instead of) the real screenshot. */
function paintArt(g, w, h, spec, seed, t = 0) {
  const r = rng(seed);
  const [a, b, c] = spec.pal;
  const lg = g.createLinearGradient(0, 0, w, h);
  lg.addColorStop(0, a);
  lg.addColorStop(0.55, b);
  lg.addColorStop(1, c);
  g.fillStyle = lg;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    g.save();
    g.translate(w * r(), h * r());
    g.rotate(r() * Math.PI + t * 0.1 * (i % 2 ? 1 : -1));
    g.globalAlpha = spec.bright ? 0.08 + r() * 0.1 : 0.1 + r() * 0.18;
    g.fillStyle = spec.bright || i % 2 ? '#fff' : '#000';
    const bh = w * (0.04 + r() * 0.08);
    g.fillRect(-w, -bh / 2, w * 2, bh);
    g.restore();
  }
  for (let i = 0; i < 12; i++) {
    g.save();
    g.translate(w * r() + Math.sin(t * 0.7 + i) * 14, h * r() + Math.cos(t * 0.5 + i * 1.7) * 10);
    g.rotate(r() * Math.PI + t * 0.15);
    g.globalAlpha = 0.16 + r() * 0.22;
    g.fillStyle = '#fff';
    const s = 22 + r() * 90;
    g.beginPath();
    g.moveTo(0, -s / 2);
    g.lineTo(s / 2, s / 2);
    g.lineTo(-s / 2, s / 2);
    g.closePath();
    g.fill();
    g.restore();
  }
  g.save();
  g.textAlign = 'center';
  g.fillStyle = '#fff';
  g.shadowColor = 'rgba(0,0,0,.5)';
  g.shadowBlur = 26;
  g.font = `700 ${Math.round(h * 0.18)}px Archivo, sans-serif`;
  g.fillText(spec.title, w / 2, h * 0.52);
  g.globalAlpha = 0.85;
  g.font = `400 ${Math.round(h * 0.055)}px "IBM Plex Mono", monospace`;
  g.fillText(spec.sub, w / 2, h * 0.62);
  g.restore();
  g.globalAlpha = 1;
  g.fillStyle = 'rgba(0,0,0,.06)';
  for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.2);
}

export class Media {
  constructor(onProgress) {
    this.count = WORKS.length;
    this.pending = 0;
    this.done = 0;
    this.onProgress = onProgress;
    this.works = WORKS.map((s, i) => this.make(s, i, 1024, 576));
    this.service = SERVICES.map((s, i) => this.make(s, 100 + i, 1600, 900));
  }
  make(spec, seed, w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    paintArt(g, w, h, spec, seed);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
    const small = document.createElement('canvas');
    small.width = 64;
    small.height = 36;
    small.getContext('2d').drawImage(c, 0, 0, 64, 36);
    const blur = new THREE.CanvasTexture(small);
    blur.colorSpace = THREE.SRGBColorSpace;
    blur.wrapS = blur.wrapT = THREE.MirroredRepeatWrapping;
    const m = { c, g, tex, blur, small, spec, seed, aspect: w / h, photo: false };
    if (spec.img) {
      this.pending++;
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => {
        const k = Math.max(w / im.width, h / im.height),
          dw = im.width * k,
          dh = im.height * k;
        g.clearRect(0, 0, w, h);
        g.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
        tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.needsUpdate = true;
        small.getContext('2d').drawImage(c, 0, 0, 64, 36);
        blur.needsUpdate = true;
        m.photo = true;
        this.tick();
      };
      im.onerror = () => this.tick();
      im.src = IMG + spec.img;
    }
    return m;
  }
  tick() {
    this.done++;
    this.onProgress?.(this.done / this.pending);
  }
  get progress() {
    return this.pending ? this.done / this.pending : 1;
  }
  update(t) {
    // generated service art drifts until a photo replaces it
    if (t - (this._last ?? -1) < 0.12) return;
    this._last = t;
    for (const m of this.service)
      if (!m.photo) {
        paintArt(m.g, m.c.width, m.c.height, m.spec, m.seed, t);
        m.tex.needsUpdate = true;
      }
  }
}
