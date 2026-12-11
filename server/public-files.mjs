import { THEMES } from '../public/config.mjs';

export const PUBLIC_FILES = [
  'index.html', 'style.css', 'app.mjs', 'config.mjs', 'state.mjs', 'graphics.mjs', 'export.mjs',
  'i18n.mjs', 'roster.mjs', 'jersey.mjs', 'assets/los-vecinos.png', ...Object.values(THEMES)
];
