# Position Xero experience

An independently written recreation of the Position Xero experience page. It uses Vite, native JavaScript, CSS, and Three.js. The sculpture and textures are original approximations. Project, service, and founder images are Position Xero reference assets, used with permission reported by the applicant. Blog card photos are from Unsplash.

## Run locally

Use Node.js 20 or newer.

```sh
npm ci
npm run dev
```

## Checks and production build

```sh
npm test
npm run format:check
npm run build
npm run preview
```

## Project structure

- `src/main.js` starts the page and interface.
- `src/content.js` contains the section and project data.
- `src/*-view.js` and `src/scene-views.js` contain the page markup.
- `src/scenes.js` coordinates scrolling and scene transitions.
- `src/sculpture.js` creates the lazily loaded Three.js scene.
- `src/grid.js` draws the curved background grid.
- `src/ui.js` handles navigation and the revenue calculator.
- `src/styles/` contains the page styles.
- `src/assets/` contains the baked original textures.
- `public/images/` contains the reference project and service images.
- `tests/` covers the shared calculations.

The page uses Inter, Archivo, and IBM Plex Mono through their Fontsource packages.

The blog card photos link to the original Unsplash photo pages: [1521791136064](https://unsplash.com/photos/1521791136064-7986c2920216), [1725258080098](https://unsplash.com/photos/1725258080098-727051947997), and [1460925895917](https://unsplash.com/photos/1460925895917-afdab827c52f). All implementation code and generated 3D textures in this project were authored for this recreation.

The texture generator in `scripts/generate-textures.py` requires Python and Pillow. The committed textures are ready to use, so Python is unnecessary for normal development and builds.

## Deploy on Vercel

Import the repository as a Vite project. Set the build command to `npm run build` and the output directory to `dist`. The page includes a `noindex` robots meta tag.
