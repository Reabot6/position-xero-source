import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

/* Lenis smooth scroll + ScrollTrigger: one trigger per chapter publishes a
   0..1 progress, items fire enter/leave events, and snapping parks the page
   on each project, each light chapter and each service card. */
export class ScrollManager {
  constructor({ onSection, reduce }) {
    this.lenis = new Lenis({ lerp: reduce ? 1 : 0.1, smoothWheel: !reduce });
    this.lenis.on('scroll', ScrollTrigger.update);
    this.onSection = onSection;
    this.section = 'kv';
    this.triggers = new Map();
    this.handlers = { works: [], service: [] };
    this.p = {
      worksTitle: 0,
      worksProgress: 0,
      worksOutro: 0,
      missionIn: 0,
      missionRaw: 0,
      calcIn: 0,
      vision: 0,
      visionOut: 0,
      serviceIn: 0,
      serviceProgress: 0,
      cognexaIn: 0,
      cognexa: 0,
    };
  }
  raf(t) {
    this.lenis.raf(t);
  }
  get velocity() {
    return this.lenis.velocity;
  }
  get scroll() {
    return this.lenis.scroll;
  }
  enter(s) {
    if (this.section === s) return;
    this.section = s;
    document.body.dataset.section = s;
    this.onSection?.(s);
  }
  on(kind, fn) {
    this.handlers[kind].push(fn);
  }
  emit(kind, i, on) {
    for (const f of this.handlers[kind]) f(i, on);
  }
  init() {
    const sec = (n) => document.querySelector(`[data-top-section="${n}"]`);
    const add = (k, cfg) => {
      const t = ScrollTrigger.create(cfg);
      this.triggers.set(k, t);
      return t;
    };
    const enter = (s) => ({ onEnter: () => this.enter(s), onEnterBack: () => this.enter(s) });
    const prog = (key) => ({
      onUpdate: (s) => {
        this.p[key] = s.progress;
      },
    });

    add('kv', {
      trigger: sec('kv'),
      start: 'top bottom',
      end: 'bottom bottom-=100px',
      ...enter('kv'),
    });
    add('works_intro', {
      trigger: sec('works_intro'),
      start: 'top bottom',
      end: 'bottom bottom',
      ...prog('worksTitle'),
      ...enter('works_intro'),
    });
    const works = sec('works'),
      items = gsap.utils.toArray('.works-scroll__item');
    add('works_snap', {
      trigger: works,
      start: 'top top',
      end: 'bottom bottom',
      snap: { snapTo: 1 / (items.length - 1), duration: 1, directional: false },
    });
    add('works_event', {
      trigger: works,
      start: 'top bottom',
      end: 'bottom bottom',
      ...enter('works'),
    });
    add('works_progress', {
      trigger: works,
      start: 'top bottom',
      end: 'bottom top',
      ...prog('worksProgress'),
    });
    items.forEach((el, i) =>
      add(`works_item_${i}`, {
        trigger: el,
        start: 'top center',
        end: 'bottom center',
        onEnter: () => this.emit('works', i, true),
        onEnterBack: () => this.emit('works', i, true),
        onLeave: () => this.emit('works', i, false),
        onLeaveBack: () => this.emit('works', i, false),
      }),
    );
    add('works_outro', {
      trigger: sec('works_outro'),
      start: 'top bottom',
      end: 'bottom bottom',
      ...prog('worksOutro'),
      ...enter('works_outro'),
    });
    add('mission_in', {
      trigger: sec('mission_in'),
      start: 'top bottom',
      end: 'top top',
      ...prog('missionIn'),
      ...enter('mission_in'),
    });
    add('mission', {
      trigger: sec('mission'),
      start: 'top bottom',
      end: 'bottom bottom',
      ...prog('missionRaw'),
      ...enter('mission'),
    });
    add('calc', {
      trigger: sec('calc'),
      start: 'top bottom',
      end: 'top top',
      ...prog('calcIn'),
      ...enter('calc'),
    });
    add('vision', {
      trigger: sec('vision'),
      start: 'top bottom',
      end: 'top top',
      ...prog('vision'),
      ...enter('vision'),
    });
    add('vision_out', {
      trigger: sec('vision_out'),
      start: 'top bottom',
      end: 'top top',
      ...prog('visionOut'),
      ...enter('vision_out'),
    });

    // snap stops weighted by how long each light chapter should hold
    const chain = ['works_outro', 'mission_in', 'mission', 'calc', 'vision'].map(sec);
    const w = [1.4, 1, 2.1, 2.6, 1.8],
      total = w.reduce((a, b) => a + b, 0) - 1,
      stops = [0.5 / total];
    let acc = 0;
    for (const x of w) {
      acc += x;
      stops.push(acc / total);
    }
    add('mv_snap', {
      trigger: chain[0],
      endTrigger: chain.at(-1),
      start: 'top top',
      end: 'bottom bottom',
      snap: { snapTo: stops.filter((s) => s <= 1), duration: 1, directional: false },
    });
    add('vision_service', {
      trigger: sec('vision_out'),
      endTrigger: sec('service_in'),
      start: 'top bottom',
      end: 'bottom top',
      snap: { snapTo: [0, 1], duration: 1, directional: false },
    });

    add('service_in', {
      trigger: sec('service_in'),
      start: 'top bottom+=150%',
      end: 'top center',
      ...prog('serviceIn'),
      ...enter('service_in'),
    });
    const svc = sec('service');
    add('service_snap', {
      trigger: svc,
      start: 'top top',
      end: 'bottom bottom',
      snap: {
        snapTo: [0, 0.4, 1],
        duration: 1,
        directional: false,
      } /* end stop: slow scrolling cannot get held */,
    });
    add('service_progress', {
      trigger: svc,
      start: 'top bottom',
      end: 'bottom top',
      ...prog('serviceProgress'),
    });
    gsap.utils.toArray('.service-scroll__item').forEach((el, i) => {
      const s = i === 2 ? 'cognexa' : 'service';
      add(`service_item_${i}`, {
        trigger: el,
        start: 'top bottom',
        end: 'bottom bottom',
        onEnter: () => {
          this.emit('service', i, true);
          this.enter(s);
        },
        onEnterBack: () => {
          this.emit('service', i, true);
          this.enter(s);
        },
        onLeave: () => this.emit('service', i, false),
        onLeaveBack: () => this.emit('service', i, false),
      });
      if (i === 2)
        add('cognexa_in', {
          trigger: el,
          start: 'top bottom',
          end: 'bottom bottom',
          ...prog('cognexaIn'),
        });
    });
    add('cognexa', {
      trigger: sec('cognexa'),
      start: 'top bottom',
      end: 'bottom bottom',
      snap: { snapTo: [0.9], duration: 1, directional: false },
      ...prog('cognexa'),
      onEnterBack: () => this.enter('cognexa'),
      onLeave: () => this.enter('footer'),
    });
    ScrollTrigger.refresh();
  }
  to(target, opts = {}) {
    this.lenis.scrollTo(target, {
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      ...opts,
    });
  }
}
export { ScrollTrigger, gsap };
