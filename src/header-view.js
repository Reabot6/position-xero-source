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
      <a href="https://www.positionxero.com/packages">Packages</a
      ><a href="https://www.positionxero.com/blog/">Blog</a
      ><a href="https://www.positionxero.com/work">Work</a
      ><a href="https://www.positionxero.com/about">About</a
      ><a href="https://www.positionxero.com/cognexa">Cognexa</a
      ><a href="https://wa.me/27662412155">WhatsApp us</a>
    </nav>
  </header>
`;
