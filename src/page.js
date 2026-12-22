import { html } from './html.js';
import { sections } from './content.js';
import { headerView } from './header-view.js';
import { sceneViews } from './scene-views.js';
import { contentView } from './content-view.js';

export function renderPage() {
  const nav = sections
    .map(([id, label]) => html`<a href="#${id}" data-scene="${id}">${label}</a>`)
    .join('');
  document.querySelector('#app').innerHTML = html`
    ${headerView}
    <main>${sceneViews}${contentView}</main>
    <nav class="scene-nav" aria-label="Experience sections">${nav}</nav>
  `;
}
