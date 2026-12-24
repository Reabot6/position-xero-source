# Position Xero experience recreation

An independent recreation of the Position Xero experience page, built to follow its visual system, scroll choreography, 3D scenes and interactions as closely as possible.

**Reference:** [positionxero.com/experience](https://www.positionxero.com/experience)

This is a portfolio recreation, not the official Position Xero website. Brand and reference media belong to their respective owners.

## How I approached it

I went back to pen and paper before trying to force the whole experience through code. I sketched the sections, mapped how they relate to one another and thought through what should move, stay fixed or change as someone scrolls. I first tried to build much of it by hand because I wanted to understand the parts I was putting together.

As the 3D scene and scroll timing became more involved, I went back to the reference and studied the behavior more closely. I tested the rendering and motion in smaller pieces, then used the tools that fit each problem. That helped me refine the implementation without treating the tools as shortcuts.

## Technology and architecture

- **Vite** serves the page locally and builds the production bundle.
- **Native JavaScript modules and HTML** provide the page structure and interface. React is not used in this project.
- **Three.js and WebGL** render the tile wall, glass X, project panels and service environments.
- **Custom GLSL shaders** handle refraction, lighting, project imagery, transition wipes and bloom.
- **GSAP, ScrollTrigger and SplitText** coordinate scroll progress, section transitions and text reveals.
- **Lenis** provides smooth scrolling and shares scroll updates with ScrollTrigger.
- **Fontsource** supplies Inter, Archivo and IBM Plex Mono locally.

`index.html` contains the page content and overlay markup. `src/main.js` wires the interface, effects and WebGL engine together. The scroll manager publishes section progress to the renderer and overlay controllers, so the 3D scenes and the copy respond to the same scroll state.

The WebGL engine renders separate scene layers to render targets before compositing them. Keeping the scenes separate makes it possible to transition from the curved tile wall to the light chapter and service environments, while the prism shader samples the scene behind the glass. Project panels and bloom are composited in later passes.

The footer keeps the previous primary project’s four-column navigation and legal links. Its offer section uses the XERO vector wordmark, construction guides and a scroll-triggered canvas reveal. The existing pricing data and contact links remain connected to the site’s currency and navigation behavior.

The page has a no-WebGL fallback and handles context loss. Reduced-motion settings skip the loader and reduce scroll smoothing. Project and service imagery is requested from the public Position Xero site, and the blog thumbnails are served by Unsplash; those images need a network connection.

## Project structure

```text
.
├── index.html                    # Page content, metadata and overlay markup
├── src/
│   ├── main.js                   # Application startup and controller wiring
│   ├── animation-effects.js      # Loader and footer wordmark effects
│   ├── scroll.js                 # Lenis and ScrollTrigger coordination
│   ├── ui.js                     # Overlay, text and calculator behavior
│   ├── experience-ui.js          # Navigation, header and currency controls
│   ├── currency.js               # Price formatting
│   ├── revenue.js                # Calculator arithmetic
│   ├── mark.js                   # Reference mark geometry and motion
│   ├── base.css                  # Shared design tokens and base styles
│   ├── style.css                 # Page and responsive styles
│   └── gl/
│       ├── engine.js             # WebGL render pipeline and scene composition
│       ├── wall.js               # Curved tile wall and construction grid
│       ├── prism.js              # Glass X and its custom shaders
│       ├── prism-motion.js       # Prism interaction and motion state
│       ├── panels.js             # Project panels and service environments
│       ├── textures.js           # Procedural textures and project media
│       └── util.js               # Shared render passes and geometry helpers
├── test/                         # Currency, geometry, motion and calculator tests
├── scripts/                      # Optional local screenshot comparison helpers
├── package.json                  # Dependencies and npm scripts
├── package-lock.json
├── vite.config.js
└── vercel.json
```

## Run locally

Use Node.js **20.19 or newer in the 20.x line**, or **22.12 or newer**. No application environment variables are required.

```sh
npm ci
npm run dev
```

Vite prints the local URL after the development server starts.

## Checks and production build

```sh
npm test
npm run format:check
npm run build
npm run preview
```

`npm run format` applies the project’s Prettier configuration. The test suite covers currency formatting, calculator arithmetic, reference mark geometry and prism motion. `vercel.json` runs the tests before building and serves the page at `/experience`.

For a local screenshot capture, start the development server and run:

```sh
node scripts/capture.mjs --url=http://127.0.0.1:5173/ --width=1440 --height=900 --positions=0,9000
```

The capture helper uses Chrome from `PATH`, or the executable specified by `CHROME_PATH`. Captures go under the local `docs/` folder, which is ignored by Git.

## Closing note

I take pride in understanding a problem before trying to solve it, writing code another developer can follow, and going back to the drawing board when the first approach is not working. I would bring the same curiosity and attention to detail to a team, and I look forward to the possibility of working with you.
