import { projects, sections } from './content.js';
import { drawGrid } from './grid.js';
import { clamp, fade, sceneProgress } from './math.js';

const select = (selector) => document.querySelector(selector);

export function initScenes() {
  const elements = sections.map(([id]) => document.getElementById(id));
  const nav = [...document.querySelectorAll('.scene-nav a')];
  const cards = [...document.querySelectorAll('.project-card')];
  const frames = [...document.querySelectorAll('.service-frame')];
  const intro = ['.wordmark', '.intro-copy', '.news', '.scroll-hint'].map(select);
  const demand = select('.demand-copy');
  const stakes = select('.stakes-copy');
  const wash = select('.scene-wash');
  const lightCopies = [...document.querySelectorAll('.light .light-inner, .calc')];
  const holo = select('.holo');
  const backdrop = select('.backdrop');
  const serviceVisual = select('.service-visual');
  const cognexa = select('.cognexa-panel');
  const proofKind = select('.proof-kind strong');
  const proofTag = select('.proof-kind span');
  const proofTitle = select('.project-link');
  const proofDescription = select('.proof-copy p');
  const chips = select('.chips');
  const tail = select('.after');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let width, height, bounds, tailTop;
  let lastScene = -1;
  let lastProject = -1;
  let lastScroll = -1;
  let lastTail;
  let sculpture;
  let motion = 0;
  let targetMotion = 0;
  let frameRequest = 0;
  let lastPaint = 0;

  function measure() {
    width = innerWidth;
    height = innerHeight;
    bounds = elements.map((element) => ({
      top: element.offsetTop,
      height: element.offsetHeight,
    }));
    tailTop = tail.offsetTop;
    drawGrid(width, height);
    sculpture?.resize(width, height);
    lastScroll = -1;
    schedule();
  }

  function updateProject(index) {
    if (index === lastProject) return;
    lastProject = index;
    const { category, label, name, description, tags, image } = projects[index];
    proofKind.textContent = category;
    proofTag.textContent = label;
    proofTitle.textContent = name;
    proofTitle.href =
      image === 'cognexa'
        ? 'https://www.cognexa.co.za'
        : `https://www.positionxero.com/work#${image}`;
    proofDescription.textContent = description;
    chips.replaceChildren(
      ...tags.map((tagName) => {
        const chip = document.createElement('span');
        chip.textContent = tagName;
        return chip;
      }),
    );
  }

  function positionCards(projectProgress) {
    updateProject(Math.round(projectProgress));
    cards.forEach((card, index) => {
      const distance = index - projectProgress;
      const absolute = Math.abs(distance);
      card.style.transform = `translate(-50%,-50%) translateX(${distance * width * 0.57}px) translateZ(${-absolute * 190}px) rotateY(${-distance * 20}deg)`;
      card.style.opacity = absolute > 2 ? 0 : clamp(1 - absolute * 0.22);
      card.style.zIndex = String(20 - Math.round(absolute * 4));
    });
  }

  function updateInterface(scrollY) {
    let scene = 0;
    bounds.forEach((bound, index) => {
      if (scrollY >= bound.top - 1) scene = index;
    });
    const progress = sceneProgress(scrollY, bounds[scene].top, bounds[scene].height, height);
    const pastScenes = scrollY >= tailTop;
    const lightTransition = scene === 1 && (scrollY - bounds[1].top) / height > 6.8;
    const sceneChanged = scene !== lastScene;
    document.body.classList.toggle('is-light', (lightTransition || scene >= 2 && scene <= 4) && !pastScenes);

    if (sceneChanged || pastScenes !== lastTail) {
      document.body.classList.toggle('past-scenes', pastScenes);
      document.body.classList.toggle('dark-tail', pastScenes);
      document.body.classList.toggle('service-scene', scene === 5 && !pastScenes);
      document.body.classList.toggle('proof-scene', scene === 1);
      backdrop.style.opacity = pastScenes ? '0' : '1';
      holo.style.opacity = scene === 0 ? '.10' : scene === 1 ? '.23' : scene === 5 ? '.22' : '0';
      holo.firstElementChild.textContent =
        scene === 0
          ? 'XERO XERO XERO   XERO XERO XERO   XERO XERO XERO'
          : 'WORKS WORKS WORKS   WORKS WORKS WORKS   WORKS WORKS WORKS';
      nav.forEach((link, index) => {
        link.classList.toggle('active', index === scene);
        if (index === scene) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      lastScene = scene;
      lastTail = pastScenes;
    }

    document.body.classList.toggle('show-nav', scrollY > height * 0.28 && !pastScenes);
    if (scene === 0 || scene === 1 || scene === 5) {
      holo.style.transform = `translateX(${Math.sin((scrollY / height) * 0.3) * 2}%) scale(${scene === 0 ? 1 : 1.15})`;
    }

    const heroProgress = scrollY / height;
    if (scene === 0) {
      const introOpacity = 1 - fade(heroProgress, .88, 1.3);
      const demandOpacity = fade(heroProgress, 1.05, 1.45) * (1 - fade(heroProgress, 2.35, 2.7));
      intro.forEach((element) => {
        element.style.opacity = introOpacity;
        element.style.visibility = introOpacity < 0.02 ? 'hidden' : 'visible';
      });
      demand.style.opacity = demandOpacity;
      demand.style.visibility = demandOpacity < 0.02 ? 'hidden' : 'visible';
      demand.style.transform = `translateY(${(1 - demandOpacity) * 24}px)`;
      const stakeOpacity = fade(heroProgress, 2.45, 2.85) * (1 - fade(heroProgress, 3.4, 3.71));
      stakes.style.opacity = stakeOpacity;
      stakes.style.visibility = stakeOpacity < .02 ? 'hidden' : 'visible';
      [...stakes.children].forEach((line, index) => {
        line.style.opacity = fade(heroProgress, 2.45 + index * .12, 2.75 + index * .12);
      });
    }

    let project = 0;
    if (scene === 1) {
      const local = (scrollY - bounds[1].top) / height;
      project = clamp(local / 6.3) * (projects.length - 1);
      positionCards(project);
      const exit = fade(local, 6.0, 7.2);
      wash.style.clipPath = `ellipse(${exit * 170}% ${exit * 130}% at 50% 120%)`;
      select('.proof-copy').style.opacity = 1 - fade(local, 6.2, 6.7);
    }

    if (scene === 5) {
      const local = (scrollY - bounds[5].top) / height;
      const serviceProgress = fade(local, .6, 1.4);
      const panelProgress = fade(local, 3.65, 4.4);
      cognexa.style.opacity = panelProgress;
      cognexa.style.visibility = panelProgress > .02 ? 'visible' : 'hidden';
      cognexa.style.transform = `scale(${1.04 - panelProgress * .04})`;
      cognexa.inert = panelProgress < .95;
      frames.forEach((frame, index) => {
        const opacity = index === 0 ? 1 - serviceProgress : serviceProgress;
        frame.style.opacity = opacity * (1 - panelProgress);
        frame.style.transform = `translateY(${(1 - opacity) * 20}px)`;
      });
      serviceVisual.classList.toggle('search-visual', serviceProgress > 0.5);
    }

    if (scene >= 2 && scene <= 4) {
      const local = (scrollY - bounds[scene].top) / height;
      const copy = lightCopies[scene - 2];
      const enter = reducedMotion.matches ? 1 : fade(local, 0, .55);
      const exit = scene === 4 ? 1 - fade(local, 1.8, 3.3) : 1;
      copy.style.opacity = enter * exit;
      copy.style.transform = `translateY(${(1 - enter) * 20}px)`;
      copy.style.filter = enter < 1 ? `blur(${(1 - enter) * 9}px)` : 'none';
      const heading = copy.querySelector('h2');
      if (heading) {
        heading.style.clipPath = enter < 1
          ? `inset(0 0 ${(1 - enter) * 100}% 0)` : 'none';
      }
      if (scene === 2 || scene === 4) {
        const rows = copy.querySelectorAll(scene === 2 ? '.position-list > div' : '.steps article');
        rows.forEach((row, index) => {
          const reveal = reducedMotion.matches ? 1 : fade(local, .12 + index * .08, .42 + index * .08);
          row.style.opacity = reveal;
          row.style.transform = `translateY(${(1 - reveal) * 14}px)`;
        });
      }
      if (scene === 4) {
        [...copy.querySelectorAll('.steps article')].forEach((row, index) => {
          const leave = fade(local, 2.0 + index * .16, 2.8 + index * .16);
          const reveal = reducedMotion.matches ? 1 : fade(local, .12 + index * .08, .42 + index * .08);
          row.style.opacity = reveal * (1 - leave);
          row.style.transform = `translateY(${(1 - reveal) * 14 - leave * 18}px)`;
        });
        const remaining = 1 - fade(local, 2.1, 4.3);
        copy.closest('.sticky').style.clipPath = remaining === 1
          ? 'none'
          : `ellipse(${remaining * 170}% ${remaining * 150}% at 50% 120%)`;
      }
    }

    document.body.classList.toggle('cognexa-scene', scene === 5 && !pastScenes && (scrollY - bounds[5].top) / height > 4.0);

    targetMotion = scrollY / height;
    const serviceLocal = scene === 5 ? (scrollY - bounds[5].top) / height : 0;
    sculpture?.setState({ section: scene, progress: scene === 5 ? serviceLocal / 6.4 : progress, project });
    return (scene < 2 || scene === 2 || scene === 4 || scene === 5) && !pastScenes;
  }

  function schedule() {
    if (!frameRequest) frameRequest = requestAnimationFrame(render);
  }

  function render(time) {
    frameRequest = 0;
    const scrollY = window.scrollY;
    let showSculpture = (lastScene < 2 || lastScene === 2 || lastScene === 4 || lastScene === 5) && !lastTail;
    const scrollChanged = scrollY !== lastScroll;
    if (scrollChanged) {
      showSculpture = updateInterface(scrollY);
      lastScroll = scrollY;
    }
    if (sculpture && showSculpture) {
      const elapsed = Math.min(50, Math.max(1, time - lastPaint));
      const moving = Math.abs(targetMotion - motion) > 0.001;
      if (scrollChanged || moving || time - lastPaint >= 33 || reducedMotion.matches) {
        const easing = 1 - Math.pow(0.925, elapsed / (1000 / 60));
        motion = reducedMotion.matches ? targetMotion : motion + (targetMotion - motion) * easing;
        sculpture.render(time, motion, width, height, reducedMotion.matches);
        lastPaint = time;
      }
      if (!reducedMotion.matches) schedule();
    }
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure, { once: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) schedule();
  });
  reducedMotion.addEventListener('change', schedule);
  measure();
  positionCards(0);

  // Keep the page interactive while the 3D renderer and its textures load.
  import('./sculpture.js')
    .then(({ createSculpture }) => {
      sculpture = createSculpture(width, height, schedule);
      lastScroll = -1;
      schedule();
    })
    .catch(() => {
      select('#three').classList.add('fallback');
      select('#three').textContent = 'X';
    });
}
