import { revenueEstimate } from './math.js';

const numberFormat = new Intl.NumberFormat('en-ZA', {
  maximumFractionDigits: 0,
});
const money = (value) => `R${numberFormat.format(value).replace(/\s/g, ',')}`;

function initCalculator() {
  const ranges = [0, 1, 2].map((index) => document.querySelector(`#range${index}`));
  const values = [0, 1, 2].map((index) => document.querySelector(`#value${index}`));
  const year = document.querySelector('#year');
  const monthly = document.querySelector('#monthly');

  function update() {
    const [value, leads, closeRate] = ranges.map((range) => Number(range.value));
    const estimate = revenueEstimate(value, leads, closeRate);

    values[0].textContent = money(value);
    values[1].textContent = leads;
    values[2].textContent = `${closeRate}%`;
    year.textContent = money(estimate.yearly);
    monthly.textContent = `${money(estimate.monthly)}/mo · ${Number(estimate.customers.toFixed(2))} new customers/mo`;

    ranges.forEach((range) => {
      const fill =
        ((Number(range.value) - Number(range.min)) / (Number(range.max) - Number(range.min))) * 100;
      range.style.setProperty('--fill', `${fill}%`);
    });
  }

  ranges.forEach((range) => range.addEventListener('input', update));
  update();
}

function initNavigation() {
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.mobile-menu');

  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
  }

  toggle.addEventListener('click', () => {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });
  menu.addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      toggle.focus();
    }
  });
  window.addEventListener('resize', () => {
    if (innerWidth > 850 && toggle.getAttribute('aria-expanded') === 'true') setMenu(false);
  });
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (Math.abs(y - lastY) > 3) {
      document.body.classList.toggle('header-hidden', y > 100 && y > lastY && !document.body.classList.contains('menu-open'));
      lastY = y;
    }
  }, { passive: true });

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const target = document.getElementById(link.getAttribute('href').slice(1));
      if (!target) return;
      event.preventDefault();
      const isDemandTab = link.closest('.scene-nav') && target.id === 'demand';
      const top = target.offsetTop + (isDemandTab ? innerHeight * 0.4 : 0);
      const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top, behavior: reducedMotion ? 'instant' : 'smooth' });
      history.replaceState(null, '', `#${target.id}`);
    });
  });
}

export function initUI() {
  initCalculator();
  initNavigation();
}
