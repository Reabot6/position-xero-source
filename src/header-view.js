import { html } from './html.js';
import { brandMark } from './art.js';

export const headerView = html`
  <div class="backdrop" aria-hidden="true">
    <div class="holo">
      <div>
        XERO XERO XERO<br />
        XERO XERO XERO<br />XERO XERO XERO
      </div>
    </div>
    <canvas id="grid"></canvas>
    <div id="three"></div>
    <div class="grain"></div>
  </div>
  <header>
    <a class="brand" href="#demand">${brandMark}<strong>POSITION XERO</strong></a>
    <nav class="top-links">
      <a href="https://www.positionxero.com/packages">Packages</a
      ><a href="https://www.positionxero.com/blog/">Blog</a
      ><a href="https://www.positionxero.com/work">Work</a
      ><a href="https://www.positionxero.com/about">About</a
      ><a href="https://www.positionxero.com/cognexa">Cognexa</a>
    </nav>
    <a class="whatsapp" href="https://wa.me/27662412155">WhatsApp us</a>
    <button class="menu-toggle" aria-label="Open menu" aria-expanded="false">
      <span></span><span></span>
    </button>
    <nav class="mobile-menu">
      <div class="menu-links">
        <a href="https://www.positionxero.com/">Home</a>
        <a href="https://www.positionxero.com/packages">Packages</a>
        <a href="https://www.positionxero.com/how-we-work">How we work</a>
        <a href="https://www.positionxero.com/web-design-south-africa">Web Development</a>
        <a href="https://www.positionxero.com/seo">SEO</a>
        <a href="https://www.positionxero.com/packages#more">Something more?</a>
        <a href="https://www.positionxero.com/packages#more">Ads</a>
        <a href="https://www.positionxero.com/blog/">Blog</a>
        <a href="https://www.positionxero.com/work">Work</a>
        <a href="https://www.positionxero.com/about">About</a>
        <a href="https://www.positionxero.com/cognexa">Cognexa</a>
        <a href="https://wa.me/27662412155?text=Hi%20Position%20Xero%2C%20I%27d%20like%20a%20website%20for%20my%20business.">WhatsApp us</a>
      </div>
      <div class="menu-socials">
        <a href="https://www.positionxero.com/blog/">Blog</a>
        <a href="https://instagram.com/positionxero">Instagram</a>
        <a href="https://facebook.com/profile.php?id=61596318826336">Facebook</a>
        <a href="https://tiktok.com/@positionxero">TikTok</a>
        <a href="https://linkedin.com/company/position-xero/">LinkedIn</a>
      </div>
    </nav>
  </header>
`;
