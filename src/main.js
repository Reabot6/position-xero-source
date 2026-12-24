import './style.css';
import { ScrollManager, ScrollTrigger } from './scroll.js';
import {
  buildDom,
  WorksLayer,
  Mission,
  Vision,
  CalcView,
  Calculator,
  ServiceLayer,
  Cognexa,
  Rail,
  Hud,
  BinaryTrail,
} from './ui.js';
import { Loader, Outro } from './animation-effects.js';
import { Engine } from './gl/engine.js';
import { setupMenu, setupCurrency, setupHeader } from './experience-ui.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 769;
const seen = document.documentElement.classList.contains('intro-seen');
const $ = (s) => document.querySelector(s);
const sm01 = (v, a, b, c, d) =>
  Math.min(1, Math.max(0, v - a) / b) * Math.max(0, 1 - Math.max(0, v - c) / d);

buildDom();
document.body.classList.add('js-enabled');

function no3d() {
  // static fallback keeps every overlay and the page readable
  document.body.classList.add('no-3d');
  $('#loading').dataset.done = 'true';
  document.body.dataset.glReady = 'true';
}

async function boot() {
  let loader = null;
  if (!seen && !reduce) {
    try {
      sessionStorage.setItem('px-intro-seen', '1');
    } catch {}
    loader = new Loader();
  }

  const engine = new Engine();
  let ok = false;
  try {
    ok = engine.init($('#gl'), {
      mobile: coarse,
      reducedMotion: reduce,
      onMedia: (p) => loader?.setProgress(0.5 + p * 0.5),
    });
  } catch (e) {
    console.error('[rebuild] 3D boot failed', e);
  }
  if (!ok) {
    loader?.hide();
    no3d();
  }

  const hud = new Hud(),
    works = new WorksLayer(),
    mission = new Mission(),
    vision = new Vision(),
    calcView = new CalcView(),
    svc = new ServiceLayer(),
    cg = new Cognexa();
  const calculator = new Calculator();
  const sm = new ScrollManager({
    reduce,
    onSection: (s) => {
      if (ok) engine.changeSection(s);
      hud.update(s);
      works.setVisible(s === 'works' || s === 'works_outro');
      svc.setVisible(['service', 'service_in', 'cognexa'].includes(s));
    },
  });
  sm.init();
  hud.update('kv');
  document.body.dataset.section = 'kv';
  sm.on('works', (i, on) => {
    if (on) works.show(i);
  });
  const rail = new Rail(sm);
  new Outro();
  setupMenu(sm.lenis);
  setupCurrency((c) => calculator.setCurrency(c));
  const header = setupHeader(() => sm.scroll);
  const trail = coarse ? null : new BinaryTrail($('.content-wrap'));

  // nav jumps go through Lenis so snapping and progress stay coherent
  document.querySelectorAll('[data-jump]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const k = a.dataset.jump,
        t = sm.triggers.get(k === 'works' ? 'works_snap' : 'cognexa');
      if (t) sm.to(k === 'works' ? t.start + 2 : t.start + (t.end - t.start) * 0.9);
    }),
  );
  document.querySelectorAll('a[href^="#"]:not([data-jump])').forEach((a) =>
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const el = $(id);
      if (!el) return;
      e.preventDefault();
      sm.to(el, { offset: -70 });
    }),
  );

  const kvIntro = $('.kv-intro'),
    hero = $('.hero-layer'),
    stakes = $('.stakes-layer');
  let last = 0;
  const frame = (now) => {
    requestAnimationFrame(frame);
    sm.raf(now);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const p = sm.p;
    const k = Math.max(0, 1 - p.worksTitle / 0.035);
    kvIntro.style.opacity = k;
    kvIntro.toggleAttribute('inert', k < 0.05);
    const h = sm01(p.worksTitle, 0, 0.08, 0.34, 0.1);
    hero.style.opacity = h;
    hero.toggleAttribute('inert', h < 0.05);
    const st = sm01(p.worksTitle, 0.52, 0.08, 0.86, 0.14);
    stakes.style.opacity = st;
    stakes.toggleAttribute('inert', st < 0.05);
    if (ok)
      engine.setScroll({
        worksTitle: p.worksTitle,
        worksProgress: p.worksProgress,
        worksOutro: p.worksOutro,
        missionIn: p.missionIn,
        vision: p.vision,
        serviceIn: p.serviceIn,
        serviceProgress: p.serviceProgress,
        cognexaIn: p.cognexaIn,
        cognexa: p.cognexa,
        velocity: sm.velocity,
        page: sm.scroll / innerHeight,
      });
    mission.update(p.missionIn, p.calcIn, dt);
    calcView.update(p.calcIn, p.vision, dt);
    vision.update(p.vision, p.visionOut, dt);
    svc.setProgress(p.serviceIn);
    const step = (p.serviceProgress * 7 + 1) / 2,
      idx = Math.max(0, Math.min(2, Math.round(step) - 1));
    if (
      ['service', 'service_in', 'cognexa'].includes(sm.section) &&
      p.serviceIn > 0.9 &&
      (!ok || engine.cover > 0.97)
    )
      idx === 2 ? svc.hideAll() : svc.show(idx);
    cg.update(p.cognexa, sm.section);
    rail.update(sm.section);
    trail?.update(sm.section, dt);
    header();
  };
  requestAnimationFrame(frame);

  let rt = 0;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (ok) engine.resize();
      ScrollTrigger.refresh();
    }, 200);
  });

  if (!ok) return;
  if (!loader) {
    await engine.ready;
    $('#loading').dataset.done = 'true';
    engine.revealFrom(null, 1.2);
    document.body.dataset.glReady = 'true';
    return;
  }
  loader.setProgress(0.5);
  if (engine.media.pending === 0) loader.setProgress(1);
  setTimeout(() => loader.setProgress(1), 6000); // never let a slow image hold the intro
  await Promise.all([loader.finished, engine.ready]);
  engine.revealFrom(loader.texture, 3);
  await loader.hide();
  setTimeout(() => {
    document.body.dataset.glReady = 'true';
  }, 300);
}
boot();
