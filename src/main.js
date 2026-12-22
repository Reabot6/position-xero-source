import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/archivo/latin-600.css';
import '@fontsource/archivo/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './style.css';
import { renderPage } from './page.js';
import { initUI } from './ui.js';
import { initScenes } from './scenes.js';

renderPage();
initUI();
initScenes();
