import { spawn } from 'node:child_process';
import { mkdtemp, readFile, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Capture viewport frames using the installed Chromium browser and its debugging protocol.
const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, ...value] = arg.replace(/^--/, '').split('=');
    return [key, value.join('=')];
  }),
);
const url = args.url || 'http://127.0.0.1:5173/';
const width = Number(args.width || 1440);
const height = Number(args.height || 900);
const positions = (args.positions || '0').split(',').map(Number);
const output = path.resolve(args.out || 'docs/position-xero/screenshots/capture');
const executable = process.env.CHROME_PATH || 'chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'xero-capture-'));
const browser = spawn(
  executable,
  [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--enable-unsafe-swiftshader',
    ...(args.fallback !== undefined ? ['--disable-webgl'] : []),
    'about:blank',
  ],
  { stdio: 'ignore', windowsHide: true },
);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let socket;
try {
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    try {
      port = (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
    } catch {
      await sleep(100);
    }
  }
  if (!port)
    throw new Error('Chrome did not start. Set CHROME_PATH to an installed Chromium executable.');
  const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
  socket = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  let id = 0;
  const pending = new Map();
  const errors = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') {
      errors.push(
        message.params.exceptionDetails.exception?.description ||
          message.params.exceptionDetails.text,
      );
    } else if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
      errors.push(message.params.entry.text + ' ' + (message.params.entry.url || ''));
    } else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      errors.push(message.params.args.map((arg) => arg.value ?? arg.description).join(' '));
    }
  };
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const key = ++id;
      pending.set(key, { resolve, reject });
      socket.send(JSON.stringify({ id: key, method, params }));
    });
  }
  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  if (args.reduced !== undefined) {
    await send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
  }
  await send('Page.navigate', { url });
  await mkdir(output, { recursive: true });
  const states = [];
  async function saveState(file) {
    const shot = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
    });
    await writeFile(path.join(output, file), Buffer.from(shot.data, 'base64'));
    states.push(file);
  }
  if (args.early !== undefined) {
    for (const delay of [250, 400, 500]) {
      await sleep(delay);
      await saveState(`loading-${states.length + 1}.png`);
    }
  }
  for (let i = 0; i < 120; i++) {
    if (await evaluate('document.readyState === "complete" && !!document.body')) break;
    await sleep(250);
  }
  await sleep(Number(args.load || 3000));
  await mkdir(output, { recursive: true });
  const frames = [];
  for (const y of positions) {
    await evaluate(`window.scrollTo({top:${y},behavior:'instant'})`);
    await sleep(Number(args.settle || 1200));
    await evaluate(
      'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))',
    );
    if (args.pointer) {
      const [x, y] = args.pointer.split(',').map(Number);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await sleep(300);
    }
    const state = await evaluate(
      '({scrollY, width:innerWidth, height:innerHeight, documentHeight:document.documentElement.scrollHeight})',
    );
    const shot = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
    });
    const file = `y-${y}.png`;
    await writeFile(path.join(output, file), Buffer.from(shot.data, 'base64'));
    frames.push({ file, requestedY: y, ...state });
  }
  if (args.states !== undefined) {
    await evaluate('window.scrollTo({top:0,behavior:"instant"})');
    await sleep(800);
    const link = await evaluate(
      `(() => { const r = document.querySelector('.top-links a')?.getBoundingClientRect(); return r?.width > 0 && {x:r.x+r.width/2,y:r.y+r.height/2}; })()`,
    );
    if (link) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...link });
      await sleep(400);
      await saveState('hover-navigation.png');
    }
    const menu = await evaluate(
      `(() => { const b = document.querySelector('.menu-toggle'); if (!b || !b.getClientRects().length) return false; b.click(); return true; })()`,
    );
    if (menu) {
      await sleep(400);
      await saveState('menu-open.png');
      await evaluate(`document.querySelector('.menu-toggle').click()`);
    }
  }
  let probe;
  if (args.probe !== undefined) {
    probe = await evaluate(`(() => {
      const range = document.querySelector('#range0');
      const menu = document.querySelector('.menu-toggle');
      const before = document.querySelector('#year')?.textContent;
      if (range) {
        range.value = '5000';
        range.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const after = document.querySelector('#year')?.textContent;
      if (menu) menu.click();
      const menuOpened = menu?.getAttribute('aria-expanded');
      if (menu) menu.click();
      return { before, after, menuOpened, menuClosed: menu?.getAttribute('aria-expanded'),
        canvas: !!document.querySelector('#three.ready canvas'),
        fallback: !!document.querySelector('#three.fallback'),
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        emptyLinks: [...document.querySelectorAll('a')].filter(a => !a.getAttribute('href')).length,
        horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
        loading: !!document.querySelector('.loading-screen') };
    })()`);
    await evaluate(`document.querySelector('#range0')?.focus({preventScroll:true})`);
    await send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: 'ArrowRight',
      code: 'ArrowRight',
      windowsVirtualKeyCode: 39,
    });
    await send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: 'ArrowRight',
      code: 'ArrowRight',
      windowsVirtualKeyCode: 39,
    });
    probe.keyboardValue = await evaluate(`Number(document.querySelector('#range0')?.value)`);
    await evaluate(`document.querySelector('.scene-nav a[href="#method"]')?.click()`);
    await sleep(2500);
    probe.methodNavigation = await evaluate(
      `({hash:location.hash, y:scrollY, target:document.querySelector('#method')?.offsetTop})`,
    );
    await evaluate(`window.scrollTo({top:0,behavior:'instant'})`);
    await sleep(500);
    probe.reverseScrollY = await evaluate('scrollY');
  }
  await writeFile(
    path.join(output, 'capture.json'),
    JSON.stringify({ url, width, height, frames, states, errors, probe }, null, 2),
  );
  console.log(`Saved ${frames.length} frames to ${output}`);
} finally {
  socket?.close();
  browser.kill();
}
