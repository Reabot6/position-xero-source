import { gsap } from './scroll.js';
import { SplitText } from 'gsap/SplitText';
import { calculateRevenue } from './revenue.js';
import { formatAmount } from './currency.js';
gsap.registerPlugin(SplitText);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* The project copy, the work-scroll items and the service items now ship in the page markup
   (taken from the original). Kept as a hook in case a build needs to generate them. */
export function buildDom() {}

/* project copy: titles split into characters that rise in, older ones fall away */
export class WorksLayer {
  constructor() {
    this.items = $$('.works-item');
    this.layer = $('.works-layer');
    this.cur = -1;
    this.vis = false;
    this.splits = this.items.map((el) => {
      gsap.set(el, { opacity: 0 });
      return new SplitText($('.works-item__title a', el), { type: 'chars', smartWrap: true });
    });
    this.links = this.items.map((el) => $('.works-item__title a', el));
    this.more = $('.works-more a', this.layer);
  }
  setVisible(v) {
    this.vis = v;
    this.layer.dataset.visible = String(v);
    this.sync();
  }
  sync() {
    this.items.forEach((el, i) => {
      const on = this.vis && i === this.cur;
      el.dataset.current = String(on);
      on ? this.links[i].removeAttribute('tabindex') : this.links[i].setAttribute('tabindex', '-1');
    });
    this.vis ? this.more.removeAttribute('tabindex') : this.more.setAttribute('tabindex', '-1');
  }
  show(i) {
    if (i === this.cur) return;
    this.cur = i;
    this.sync();
    this.items.forEach((_, k) => {
      if (k !== i) this.hide(k);
    });
    const el = this.items[i];
    if (!el) return;
    gsap.to(el, { opacity: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
    gsap.fromTo(
      this.splits[i].chars,
      { y: 10, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.7, ease: 'power4.out', stagger: 0.01 },
    );
    gsap.fromTo(
      $$('.works-item__desc, .works-item__cats, .works-item__info', el),
      { opacity: 0 },
      { opacity: 1, duration: 0.5, delay: 0.3 },
    );
  }
  hide(i) {
    gsap.to(this.splits[i].chars, {
      y: -10,
      opacity: 0,
      duration: 0.4,
      ease: 'power2.in',
      stagger: 0.001,
    });
    gsap.to(this.items[i], { opacity: 0, duration: 0.5, ease: 'power2.inOut', overwrite: 'auto' });
  }
}

/* light-chapter blocks: the outlined title draws itself, then fills; lines and markers follow */
class MV {
  constructor(root) {
    this.root = root;
    this.lines = $$('.mv__line, .mv__col', root);
    this.markers = $$('.mv__col > i', root);
    this.ttl = $('.mv__ttl-text', root);
    this.en = $('.mv__en', root);
    this.in = 0;
    this.mag = 0;
    const len = this.ttl.getComputedTextLength?.() || 1800;
    this.len = Math.ceil(len) + 40;
    this.ttl.style.strokeDasharray = this.len;
    this.ttl.style.strokeDashoffset = this.len;
    for (const l of this.lines) {
      l.style.opacity = 0;
      l.style.transform = 'translateY(8px)';
    }
    this.en.style.opacity = 0;
  }
  update(enter, leave, dt) {
    this.in += (enter - this.in) * Math.min(1, dt * 8);
    const r = Math.round(this.in),
      target = r - (r - this.in) * 0.7; // magnetised towards fully in / fully out
    this.mag += (target - this.mag) * Math.min(1, dt * 8);
    const o = this.mag;
    this.ttl.style.strokeDashoffset = String(this.len * (1 - o));
    this.ttl.style.setProperty('--fill', String(Math.max(0, (o - 0.55) / 0.45)));
    const n = this.lines.length;
    this.lines.forEach((l, i) => {
      const k = clamp((o - (i / n) * 0.8) / 0.1),
        e = 1 - Math.pow(1 - k, 3);
      l.style.opacity = e;
      l.style.transform = `translateY(${(1 - e) * 8}px)`;
    });
    this.markers.forEach((m, i) => {
      const k = clamp((o - ((i / n) * 0.8 + 0.03)) / 0.5),
        e = 1 - Math.pow(1 - k, 2);
      m.style.backgroundSize = `${e * 100}% 100%`;
    });
    this.en.style.opacity = o;
    const out = Math.max(0, 1 - leave * 2),
      vis = enter > 0.02 && leave < 0.98;
    this.root.style.filter = `blur(${(1 - out) * 10}px)`;
    this.root.style.opacity = vis ? out : 0;
    this.root.dataset.visible = String(vis);
  }
}
export class Mission extends MV {
  constructor() {
    super($('.mv--mission'));
  }
  update(e, l, dt) {
    super.update(e, l, dt);
    this.root.style.setProperty('--mask-height', `${Math.max(0, e * 100 - 1.5)}%`);
  }
}
export class Vision extends MV {
  constructor() {
    super($('.mv--vision'));
  }
}

export class CalcView {
  constructor() {
    this.root = $('.calc');
    this.g = 0;
  }
  update(enter, leave, dt) {
    this.g += (clamp(enter * 1.6) - this.g) * Math.min(1, dt * 8);
    const o = Math.min(this.g, Math.max(0, 1 - leave * 2)),
      vis = enter > 0.02 && leave < 0.98;
    this.root.style.opacity = vis ? o : 0;
    this.root.style.filter = `blur(${(1 - o) * 8}px)`;
    this.root.dataset.visible = String(vis);
    this.root.toggleAttribute('inert', !vis);
  }
}
export class Calculator {
  constructor() {
    this.currency = 'ZAR';
    const money = (v) => formatAmount(v, this.currency);
    this.f = [
      ['calc-worth', money],
      ['calc-leads', String],
      ['calc-close', (v) => `${v}%`],
    ].map(([id, fmt]) => ({
      i: document.getElementById(id),
      o: document.getElementById(`${id}-out`),
      fmt,
    }));
    this.render = () => {
      for (const { i, o, fmt } of this.f) {
        o.textContent = fmt(+i.value) + (i.id === 'calc-worth' && +i.value >= +i.max ? '+' : '');
        i.style.setProperty(
          '--fill',
          `${(((i.value - i.min) / (i.max - i.min)) * 100).toFixed(2)}%`,
        );
        i.setAttribute('aria-valuetext', o.textContent);
      }
      const [v, l, c] = this.f.map((x) => +x.i.value),
        r = calculateRevenue(v, l, c);
      $('#calc-annual').textContent = money(r.yearly);
      $('#calc-monthly').textContent = money(r.monthly);
      $('#calc-customers').textContent =
        r.customers >= 10
          ? String(Math.round(r.customers))
          : String(Math.round(r.customers * 10) / 10);
      $('#calc-max').textContent = money(+this.f[0].i.max) + '+';
    };
    for (const x of this.f) x.i.addEventListener('input', this.render);
    this.render();
  }
  setCurrency(c) {
    this.currency = c;
    this.render();
  }
}

export class ServiceLayer {
  constructor() {
    this.layer = $('.service-layer');
    this.items = $$('.service-item');
    this.cur = -1;
    for (const e of this.items) gsap.set(e, { opacity: 0 });
  }
  setVisible(v) {
    this.vis = v;
    this.layer.dataset.visible = String(v);
  }
  show(i) {
    if (i === this.cur) return;
    this.cur = i;
    this.items.forEach((e, k) =>
      gsap.to(e, {
        opacity: k === i ? 1 : 0,
        duration: 0.5,
        delay: k === i ? 0.15 : 0,
        ease: k === i ? 'power2.out' : 'power2.inOut',
        overwrite: 'auto',
      }),
    );
  }
  hideAll() {
    if (this.cur < 0) return;
    this.cur = -1;
    for (const e of this.items)
      gsap.to(e, { opacity: 0, duration: 0.4, ease: 'power2.inOut', overwrite: 'auto' });
  }
  setProgress(p) {
    this.layer.style.opacity = this.vis ? Math.min(1, p) : 0;
  }
}

export class Cognexa {
  constructor() {
    this.root = $('.cognexa');
    this.frame = $('.cognexa__frame');
  }
  update(p, section) {
    const a = clamp((p - 0.18) / 0.42),
      b = clamp((1 - p) / 0.08),
      o = section === 'footer' ? 0 : a * b,
      vis = o > 0.01;
    this.root.style.opacity = o;
    this.root.dataset.visible = String(vis);
    this.root.toggleAttribute('inert', !vis);
    this.frame.style.setProperty('--progress', o);
  }
}

const RAIL = {
  kv: ['works_intro'],
  works: ['works_progress', 'works_outro', 'mission_in'],
  mission: ['mission'],
  calc: ['calc'],
  vision: ['vision', 'vision_out'],
  service: ['service_in', 'service_progress', 'cognexa'],
};
export class Rail {
  constructor(sm) {
    this.sm = sm;
    this.rail = $('.rail');
    this.items = new Map($$('.rail__item').map((e) => [e.dataset.rail, e]));
    for (const [k, e] of this.items)
      $('.rail__main', e).addEventListener('click', () => {
        const t = sm.triggers.get(RAIL[k][0]);
        if (t) sm.to(t.start + (k === 'works' ? innerHeight : 1));
      });
  }
  update(section) {
    this.rail.dataset.hidden = String(['kv', 'cognexa', 'footer'].includes(section));
    let live = null,
      done = null;
    for (const [k, keys] of Object.entries(RAIL)) {
      let p = 0;
      for (const key of keys) {
        const t = this.sm.triggers.get(key);
        if (t) p = Math.max(p, t.progress);
      }
      if (p > 0 && p < 1) live = k;
      if (p >= 1) done = k;
      const e = this.items.get(k);
      e.dataset.active = 'false';
      const n = Math.floor(Math.min(1, p) * 2);
      $$('.rail__sub', e).forEach((s, i) => {
        s.dataset.active = String(i < n);
      });
    }
    this.items.get(live ?? done ?? 'kv').dataset.active = 'true';
  }
}

export class Hud {
  constructor() {
    this.news = $('.news-hud');
    this.hint = $('.scroll-hint');
  }
  update(s) {
    const kv = s === 'kv';
    this.news.dataset.hidden = String(!kv);
    this.news.toggleAttribute('inert', !kv);
    this.hint.dataset.hidden = String(!kv);
    document.body.dataset.light = String(
      ['mission_in', 'mission', 'calc', 'vision', 'vision_out'].includes(s),
    );
    document.body.dataset.solidHeader = String(s === 'cognexa' || s === 'footer');
  }
}

/* binary cursor trail: short vertical runs of 0/1 spawned behind the pointer */
const ACTIVE = new Set([
  'kv',
  'works_intro',
  'works',
  'works_outro',
  'mission_in',
  'mission',
  'calc',
  'vision',
  'vision_out',
  'service_in',
  'service',
  'cognexa',
]);
const LIGHT = new Set(['mission_in', 'mission', 'calc', 'vision', 'vision_out']);
const C = {
  signal: '46, 230, 255',
  heat: '255, 106, 31',
  lead: '242, 245, 247',
  signalL: '10, 116, 138',
  heatL: '188, 68, 12',
  leadL: '20, 27, 34',
};
export class BinaryTrail {
  constructor(parent) {
    this.c = document.createElement('canvas');
    this.c.className = 'binary-trail';
    this.c.setAttribute('aria-hidden', 'true');
    parent.appendChild(this.c);
    this.g = this.c.getContext('2d');
    this.glyphs = [];
    this.alpha = 0;
    this.seeded = false;
    addEventListener('pointermove', (e) => this.track(e.clientX, e.clientY), { passive: true });
    addEventListener(
      'pointerleave',
      () => {
        this.seeded = false;
      },
      { passive: true },
    );
    addEventListener('resize', () => this.resize());
    this.resize();
  }
  resize() {
    const d = Math.min(2, devicePixelRatio || 1);
    this.w = innerWidth;
    this.h = innerHeight;
    this.c.width = this.w * d;
    this.c.height = this.h * d;
    this.g.setTransform(d, 0, 0, d, 0, 0);
  }
  track(x, y) {
    if (!this.seeded) {
      this.px = x;
      this.py = y;
      this.seeded = true;
      return;
    }
    const dx = x - this.px,
      dy = y - this.py;
    this.px = x;
    this.py = y;
    const d = Math.hypot(dx, dy);
    if (d < 0.8 || this.alpha < 0.05) return;
    const bx = -dx / d,
      by = -dy / d,
      nx = -by,
      ny = bx,
      runs = Math.min(4, 1 + Math.floor(d / 16));
    for (let i = 0; i < runs; i++) {
      const back = 16 + Math.random() * 52,
        side = (Math.random() - 0.5) * 46;
      this.spawn(x + bx * back + nx * side, y + by * back + ny * side);
    }
  }
  spawn(x, y) {
    const n = 4 + Math.floor(Math.random() * 6),
      heat = Math.random() < 0.12,
      now = performance.now();
    for (let i = 0; i < n; i++)
      this.glyphs.push({
        x,
        y: y + i * 13,
        ch: Math.random() < 0.5 ? '0' : '1',
        born: now,
        delay: i * 26,
        life: 900 + Math.random() * 700,
        lead: i === 0,
        heat,
      });
    if (this.glyphs.length > 620) this.glyphs.splice(0, this.glyphs.length - 620);
  }
  update(section, dt) {
    this.alpha += ((ACTIVE.has(section) ? 1 : 0) - this.alpha) * Math.min(1, dt * 4);
    const g = this.g;
    g.clearRect(0, 0, this.w, this.h);
    if (this.alpha < 0.01 || !this.glyphs.length) {
      if (this.alpha < 0.01) this.glyphs.length = 0;
      return;
    }
    const light = LIGHT.has(section),
      now = performance.now();
    g.font = '600 12px "IBM Plex Mono", monospace';
    g.textBaseline = 'top';
    let k = 0;
    for (const p of this.glyphs) {
      const u = (now - p.born - p.delay) / p.life;
      if (u >= 1) continue;
      this.glyphs[k++] = p;
      if (u < 0) continue;
      const a = (u < 0.05 ? u / 0.05 : 1 - (u - 0.05) / 0.95) * this.alpha;
      if (a <= 0) continue;
      if (Math.random() < 0.06) p.ch = p.ch === '0' ? '1' : '0';
      const col = light
        ? p.lead
          ? C.leadL
          : p.heat
            ? C.heatL
            : C.signalL
        : p.lead
          ? C.lead
          : p.heat
            ? C.heat
            : C.signal;
      g.fillStyle = `rgba(${col}, ${a.toFixed(3)})`;
      g.fillText(p.ch, p.x, p.y + u * 9);
    }
    this.glyphs.length = k;
  }
}
