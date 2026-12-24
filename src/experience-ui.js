import { formatAmount } from './currency.js';
const projectSlugs = [
  '',
  'tiny-homes-sa',
  'otaku-kulture',
  'cajee-botes',
  'vital-socks',
  'austek-engineering',
  'peak-leads',
];
export const projectURL = (index) =>
  index === 0
    ? 'https://www.cognexa.co.za/'
    : 'https://www.positionxero.com/work#' + projectSlugs[index];

/* Side menu (the original's slide-in panel): focus moves in and is kept there,
   Escape / backdrop / link closes it, scroll is locked while open. */
export function setupMenu(lenis) {
  const menu = document.querySelector('#side-menu'),
    toggle = document.querySelector('#menu-toggle'),
    close = document.querySelector('#menu-close');
  if (!menu || !toggle) return;
  const focusables = () => [...menu.querySelectorAll('a, button')];
  const set = (open) => {
    document.body.dataset.menuOpen = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) {
      menu.hidden = false;
      lenis?.stop();
      requestAnimationFrame(() => (close ?? focusables()[0])?.focus());
    } else {
      lenis?.start();
      toggle.focus();
      setTimeout(() => {
        if (document.body.dataset.menuOpen === 'false') menu.hidden = true;
      }, 450);
    }
  };
  toggle.addEventListener('click', () => set(document.body.dataset.menuOpen !== 'true'));
  close?.addEventListener('click', () => set(false));
  menu.addEventListener('click', (e) => {
    if (e.target.closest('.side-menu__backdrop') || e.target.closest('a')) set(false);
  });
  addEventListener('keydown', (e) => {
    if (document.body.dataset.menuOpen !== 'true') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      set(false);
      return;
    }
    if (e.key === 'Tab') {
      const f = focusables(),
        a = f[0],
        z = f.at(-1);
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus();
      }
    }
  });
}

/* Currency: same storage key and classes as the original's head script
   (px-currency = 'zar' | 'usd', html.px-zar / html.px-usd), plus a ZAR/USD switch. */
export function setupCurrency(onChange) {
  const root = document.documentElement;
  let current = root.classList.contains('px-usd') ? 'USD' : 'ZAR';
  const controls = [...document.querySelectorAll('[data-currency]')];
  const apply = (code, persist = true) => {
    current = code === 'USD' ? 'USD' : 'ZAR';
    if (persist)
      try {
        localStorage.setItem('px-currency', current.toLowerCase());
      } catch {}
    root.classList.toggle('px-usd', current === 'USD');
    root.classList.toggle('px-zar', current === 'ZAR');
    controls.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.currency === current)));
    document.querySelectorAll('[data-zar]').forEach((el) => {
      el.textContent = formatAmount(Number(el.dataset.zar), current);
    });
    onChange?.(current);
  };
  controls.forEach((b, i) => {
    b.addEventListener('click', () => apply(b.dataset.currency));
    b.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const n = controls[(i + 1) % controls.length];
        n.focus();
        apply(n.dataset.currency);
      }
    });
  });
  addEventListener('storage', (e) => {
    if (e.key === 'px-currency') apply(e.newValue === 'usd' ? 'USD' : 'ZAR', false);
  });
  apply(current, false);
}

/* Header tucks away while reading down the page below the scene, returns on scroll up. */
export function setupHeader(getScroll) {
  let last = 0;
  return () => {
    const y = getScroll(),
      ledger = document.querySelector('#ledger');
    const below = ledger && y > ledger.offsetTop - innerHeight * 0.2;
    const hide = below && y > last + 2 && document.body.dataset.menuOpen !== 'true';
    if (Math.abs(y - last) > 2) {
      document.body.dataset.headerHidden = String(hide);
      last = y;
    }
  };
}
