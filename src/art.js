import { html } from './html.js';
export const xmark =
  '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M0 0h34l16 16L66 0h34v34L84 50l16 16v34H66L50 84 34 100H0V66l16-16L0 34z" fill="currentColor"/></svg>';
export const brandMark =
  '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M0 0h27l23 31L73 0h27L64 50l36 50H73L50 69l-23 31H0l36-50z" fill="currentColor"/></svg>';
export const word = html`<svg
  viewBox="0 0 800 180"
  preserveAspectRatio="xMidYMid meet"
  aria-label="Xero"
>
  <defs>
    <filter id="rough" x="-4%" y="-8%" width="108%" height="116%">
      <feTurbulence type="fractalNoise" baseFrequency=".23" numOctaves="3" seed="8" result="n" />
      <feDisplacementMap
        in="SourceGraphic"
        in2="n"
        scale="3.8"
        xChannelSelector="R"
        yChannelSelector="G"
      />
    </filter>
  </defs>
  <g fill="#fafafa" filter="url(#rough)">
    <path d="M0 0h64l32 31 32-31h64v61l-30 29 30 29v61h-64l-32-31-32 31H0v-61l30-29L0 61z" />
    <path d="M226 0h166v38H271v31h112v39H271v32h121v40H226z" />
    <path
      fill-rule="evenodd"
      d="M425 0h132q38 0 38 38v39q0 29-36 33l38 70h-53l-35-67h-39v67h-45zm45 38v38h74q7 0 7-8V46q0-8-8-8z"
    />
    <path fill-rule="evenodd" d="M626 0h174v180H626zm43 39v102h88V39z" />
  </g>
</svg>`;
