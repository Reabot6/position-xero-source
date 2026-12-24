import * as THREE from 'three';
import { Lerper, Animator, easeOutCubic, quadPass, smooth01 } from './util.js';
import {
  createNoise,
  PointerField,
  createEnvMap,
  wordmarkTexture,
  servicesTexture,
  worksAtlasTexture,
  Media,
} from './textures.js';
import { Wall, Grid } from './wall.js';
import { Prism } from './prism.js';
import { Thumbs, ServiceScene } from './panels.js';

/* Composite: main scene, light "mission" scene (diagonal wipe), service scene
   (revealed through the prism's light plane), then a cheap bloom and a final
   pass that also performs the loader → scene ripple reveal. */
const MIX = /* glsl */ `
uniform sampler2D uMain, uMission, uService, uPointer; uniform vec2 uRes;
uniform float uMissionVis, uMissionBlur, uServiceVis; varying vec2 vUv;
void main(){
  float len = length(vUv - .5); vec2 pv = texture2D(uPointer, vUv).xy; float pl = length(pv);
  vec3 o = texture2D(uMain, vUv + pv * .01).rgb * smoothstep(1.2, 0., len) * (1. + pl * .8);
  vec3 m = texture2D(uMission, vUv - pv * .01).rgb * smoothstep(1.5, .3, len) * (1. + pl * .15);
  float range = 1. / uRes.y + abs(uMissionBlur) * .2;
  float d = vUv.y * .78 + vUv.x * .22;                                    // bottom-left → top-right blade
  o = mix(o, m, smoothstep(0., range, -d + uMissionVis * (1. + range)));
  vec3 s = texture2D(uService, vUv + pv * .01).rgb * (1. + pl * .8) * smoothstep(1.5, .3, len);
  gl_FragColor = vec4(mix(o, s, uServiceVis), 1.);
}`;
const THRESH = `uniform sampler2D uTex; varying vec2 vUv; void main(){ vec3 c = texture2D(uTex, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.95, 1.2, l), 1.); }`;
const BLUR = `uniform sampler2D uTex; uniform vec2 uDir; varying vec2 vUv;
void main(){ float w[5]; w[0]=.227; w[1]=.194; w[2]=.121; w[3]=.054; w[4]=.016; vec3 a = texture2D(uTex, vUv).rgb * w[0];
  for (int i = 1; i < 5; i++) { vec2 o = uDir * float(i); a += (texture2D(uTex, vUv + o).rgb + texture2D(uTex, vUv - o).rgb) * w[i]; } gl_FragColor = vec4(a, 1.); }`;
const FINAL = /* glsl */ `
#define PI 3.14159265359
uniform sampler2D uScene, uBloom, uThumbs, uLoader; uniform float uLoaded, uAspect, uThumbsA; varying vec2 vUv;
void main(){
  vec2 c = vUv - .5; vec3 col;
  if (uLoaded < .999) {
    if (uAspect > 1.) c.y /= uAspect; else c.x *= uAspect;
    float r = smoothstep(0., .2 + uLoaded * .7, -length(c) + uLoaded * 1.4);
    vec2 ripple = sin(r * PI) * normalize(c + 1e-6) * .1;
    vec2 su = (vUv - .5) * (.5 + uLoaded * .5) + .5 - ripple;
    vec3 sc = texture2D(uScene, su).rgb + texture2D(uBloom, su).rgb * .25;
    vec4 th = texture2D(uThumbs, su); sc = mix(sc, th.rgb, th.a * uThumbsA);
    vec2 lu = vUv - ripple - .5; float mask = 1.;
    if (uAspect > 1.) { lu.y /= uAspect; lu /= .8; mask = smoothstep(.5, .4, abs(lu.x)); } else lu.x *= uAspect;
    col = mix(texture2D(uLoader, lu + .5).rgb * mask, sc * 1.3, smoothstep(0., .5, r));
  } else {
    col = texture2D(uScene, vUv).rgb + texture2D(uBloom, vUv).rgb * .25;
    vec4 th = texture2D(uThumbs, vUv); col = mix(col, th.rgb, th.a * uThumbsA) * 1.3;
  }
  gl_FragColor = vec4(col, 1.);
}`;

export class Engine {
  init(container, { mobile = false, reducedMotion = false, onMedia } = {}) {
    this.container = container;
    this.mobile = mobile;
    try {
      this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    } catch {
      return false;
    }
    if (!this.r.getContext()) return false;
    this.dpr = Math.min(devicePixelRatio, mobile ? 1.25 : 1.5);
    this.r.setPixelRatio(this.dpr);
    this.r.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.r.domElement);
    this.r.domElement.setAttribute('aria-hidden', 'true');

    this.L = new Lerper();
    this.A = new Animator();
    this.A.register('loaded', 0);
    this.A.register('kvZoom', 1);
    this.A.register('wordmark', 1);
    this.noise = createNoise(this.r);
    this.env = createEnvMap();
    this.media = new Media(onMedia);
    this.pointer = new PointerField(this.r);
    this.logoTex = wordmarkTexture();
    this.atlasTex = worksAtlasTexture();
    this.svcTex = servicesTexture();

    // main scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0);
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
    this.camera.position.set(0, 0, 10);
    this.wall = new Wall(this.r, {
      noise: this.noise.texture,
      logo: this.logoTex,
      title: this.atlasTex,
      pointer: this.pointer.texture,
      media: this.media,
      mobile,
    });
    this.scene.add(this.wall.mesh);
    this.grid = new Grid();
    this.scene.add(this.grid.group);
    this.wordmark = new THREE.Mesh(
      new THREE.PlaneGeometry(28, (28 * 250) / 1204),
      new THREE.ShaderMaterial({
        vertexShader:
          'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader:
          'uniform sampler2D uTex; uniform float uA; varying vec2 vUv; void main(){ gl_FragColor = vec4(vec3(1.5), texture2D(uTex, vUv).a * uA); }',
        uniforms: { uTex: { value: this.logoTex }, uA: { value: 1 } },
        transparent: true,
        depthWrite: false,
        depthTest: false,
      }),
    );
    this.wordmark.position.set(0, 1, -15);
    this.wordmark.renderOrder = -900;
    this.scene.add(this.wordmark);
    this.prism = new Prism({ noise: this.noise.texture, env: this.env, reducedMotion });
    this.scene.add(this.prism);

    // light chapters
    this.mScene = new THREE.Scene();
    this.mScene.background = new THREE.Color('#EAF2F5');
    this.ortho = new THREE.OrthographicCamera(-4, 4, 4, -4, 0.1, 100);
    this.ortho.position.set(0, 0, 8);
    this.dive = this.ortho.clone();
    this.mGrid = new Grid({ dark: true, cylinder: false });
    this.mScene.add(this.mGrid.group);
    this.mScene.add(this.prism.outline);

    this.service = new ServiceScene(this.media, { title: this.svcTex });
    this.tScene = new THREE.Scene();
    this.thumbs = new Thumbs(this.media);
    this.tScene.add(this.thumbs.group);

    const rt = (o = {}) =>
      new THREE.WebGLRenderTarget(1, 1, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        type: THREE.HalfFloatType,
        ...o,
      });
    this.rtMain = rt({ depthBuffer: true });
    this.rtMission = rt({ depthBuffer: true });
    this.rtService = rt({ depthBuffer: true });
    this.rtThumbs = rt({ depthBuffer: true });
    this.rtMix = rt();
    this.rtBack = rt();
    this.rtBloomA = rt();
    this.rtBloomB = rt();
    this.rtBack.setSize(512, 512);
    this.prism.u.uBack.value = this.rtBack.texture;
    this.prism.su.uScene.value = this.rtService.texture;

    this.mix = quadPass(MIX, {
      uMain: { value: this.rtMain.texture },
      uMission: { value: this.rtMission.texture },
      uService: { value: this.rtService.texture },
      uPointer: { value: this.pointer.texture },
      uRes: { value: new THREE.Vector2(1, 1) },
      uMissionVis: { value: 0 },
      uMissionBlur: { value: 0 },
      uServiceVis: { value: 0 },
    });
    this.thresh = quadPass(THRESH, { uTex: { value: this.rtMix.texture } });
    this.blurH = quadPass(BLUR, {
      uTex: { value: this.rtBloomA.texture },
      uDir: { value: new THREE.Vector2(1 / 256, 0) },
    });
    this.blurV = quadPass(BLUR, {
      uTex: { value: this.rtBloomB.texture },
      uDir: { value: new THREE.Vector2(0, 1 / 256) },
    });
    this.final = quadPass(FINAL, {
      uScene: { value: this.rtMix.texture },
      uBloom: { value: this.rtBloomA.texture },
      uThumbs: { value: this.rtThumbs.texture },
      uLoader: { value: new THREE.Texture() },
      uLoaded: { value: 0 },
      uAspect: { value: 16 / 9 },
      uThumbsA: { value: 1 },
    });
    this.copy = quadPass(
      'uniform sampler2D uTex; varying vec2 vUv; void main(){ gl_FragColor = texture2D(uTex, vUv); }',
      { uTex: { value: this.rtMain.texture } },
    );

    this.ndc = new THREE.Vector2();
    this.camOff = new THREE.Vector2();
    this.projMix = new THREE.Matrix4();
    this.mVis = 0;
    this.mBlur = 0;
    this.section = 'kv';
    this.cover = 0;
    this.scroll = {
      worksTitle: 0,
      worksProgress: 0,
      worksOutro: 0,
      missionIn: 0,
      vision: 0,
      serviceIn: 0,
      serviceProgress: 0,
      cognexaIn: 0,
      cognexa: 0,
      velocity: 0,
      page: 0,
    };
    this.clock = new THREE.Clock();
    this.running = true;

    addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'touch' || e.buttons)
          this.setPointer(e.clientX, e.clientY, e.timeStamp / 1000);
      },
      { passive: true },
    );
    document.documentElement.addEventListener('pointerleave', () => this.prism.resetPointer());
    addEventListener('pointercancel', () => this.prism.resetPointer(), { passive: true });
    addEventListener(
      'pointerup',
      (e) => {
        if (e.pointerType === 'touch') this.prism.resetPointer();
      },
      { passive: true },
    );
    addEventListener('blur', () => this.prism.resetPointer());
    document.addEventListener('visibilitychange', () => {
      this.running = !document.hidden;
      if (this.running) {
        this.clock.getDelta();
        this.loop();
      } else cancelAnimationFrame(this.raf);
    });
    this.r.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
    this.resize();
    this.ready = Promise.race([this.precompile(), new Promise((r) => setTimeout(r, 2500))]).then(
      () => {
        this.clock.getDelta();
        this.loop();
      },
    );
    return true;
  }
  precompile() {
    // compile every program once before the first visible frame
    const r = this.r,
      real = r.render.bind(r),
      jobs = [];
    r.render = (s, c) => {
      jobs.push(r.compileAsync(s, c));
    };
    try {
      this.frame();
    } finally {
      r.render = real;
    }
    return Promise.all(jobs);
  }
  loop = () => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.loop);
    this.frame();
  };

  revealFrom(loaderTex, dur = 3) {
    if (loaderTex) this.final.uniforms.uLoader.value = loaderTex;
    return this.A.animate('loaded', 1, dur, easeOutCubic);
  }
  setScroll(s) {
    Object.assign(this.scroll, s);
  }
  setPointer(x, y, seconds = performance.now() / 1000) {
    this.ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    this.pointer.set(x / innerWidth, 1 - y / innerHeight);
    this.prism.hover(this.ndc.x, this.ndc.y, seconds);
  }
  changeSection(s) {
    if (this.section === s) return;
    this.section = s;
    this.A.animate('kvZoom', s === 'kv' ? 1 : 0, 1);
    this.A.animate('wordmark', s === 'kv' ? 1 : 0, 0.5);
  }
  resize() {
    const w = this.container.clientWidth,
      h = this.container.clientHeight,
      a = w / h;
    this.r.setSize(w, h);
    this.portrait = a < 0.85;
    this.camera.aspect = a;
    this.baseFov = 35 + 18 / a;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    const fit =
      (9.5 - this.wordmark.position.z) *
      Math.tan(THREE.MathUtils.degToRad(this.baseFov - 4) / 2) *
      a;
    this.wordmark.scale.setScalar(a < 1 ? Math.min(1, (fit * 2 * 0.92) / 28) : 1);
    this.ortho.left = -4 * a;
    this.ortho.right = 4 * a;
    this.ortho.top = 4;
    this.ortho.bottom = -4;
    this.ortho.updateProjectionMatrix();
    const pw = Math.round(w * this.dpr),
      ph = Math.round(h * this.dpr);
    for (const t of [this.rtMain, this.rtMission, this.rtService, this.rtThumbs, this.rtMix])
      t.setSize(pw, ph);
    this.rtBloomA.setSize(pw / 4, ph / 4);
    this.rtBloomB.setSize(pw / 4, ph / 4);
    this.wall.resize(pw, ph, this.camera);
    this.grid.resize(this.camera);
    this.service.resize(w, h);
    this.mix.uniforms.uRes.value.set(pw, ph);
    this.final.uniforms.uAspect.value = a;
    this.prism.u.uBackRes.value.set(pw, ph);
    this.prism.su.uRes.value.set(pw, ph);
    this.pointer.u.uAspect.value = a;
    this.noise.uniforms.uAspect.value = a;
  }
  quad(p, target) {
    this.r.setRenderTarget(target);
    this.r.render(p.scene, p.cam);
  }

  frame() {
    const elapsed = this.clock.getDelta(),
      dt = Math.min(elapsed, 1 / 30),
      t = this.clock.elapsedTime,
      S = this.scroll,
      L = this.L,
      n = this.media.count;
    this.A.update(dt);
    L.update(dt);
    const title = L.set('title', S.worksTitle, 0.3);
    const wp = L.set('wp', S.worksProgress, 1),
      steps = wp * (n + 1);
    const idx = L.set('wIdx', Math.round(steps) - (Math.round(steps) - steps) * 0.4, 0.5); // magnetised to whole panels
    const wVel = L.velocity('wp') * 8;
    const page = L.set('page', S.worksProgress, 0.7) * (n + 1);
    const outro = L.set('outro', S.worksOutro, 1),
      camFree = 1 - L.set('camOutro', S.worksOutro, 0.5);
    const mIn = L.set('mIn', S.missionIn, 1.5),
      vRot = L.set('vRot', S.vision, 0.5),
      sRot = L.set('sRot', S.serviceIn, 1),
      sList = L.set('sList', S.serviceIn, 0.6);
    const thumbStep = (L.set('thumbScroll', S.serviceProgress, 1) * 7 + 1) / 2;
    const tIdx = Math.min(
      4,
      L.set('tIdx', Math.round(thumbStep) - (Math.round(thumbStep) - thumbStep) * 0.4, 0.5),
    );
    const cgIn = L.set('cgIn', S.cognexaIn, 0.7);
    const cgView =
      L.set('cgView', Math.max(0, Math.min(1, Math.min(3, tIdx) - 2.5)), 0.7) + cgIn * 0.5;
    const cgFade = Math.min(1, L.set('cgFade', S.cognexa, 0.7) / 0.25);
    const vel = L.set('vel', Math.max(-30, Math.min(30, S.velocity)), 0.5),
      pg = L.set('pg', S.page, 0.5);

    this.noise.render(t);
    this.pointer.update();
    // camera: pointer parallax, kv push-in, and a perspective → orthographic morph through the works outro
    const zoom = this.A.get('kvZoom');
    this.camOff.lerp(
      new THREE.Vector2(this.ndc.x * 0.5 * camFree, this.ndc.y * 0.5 * camFree),
      Math.min(3 * dt, 1),
    );
    this.camera.position.set(
      this.camOff.x,
      this.camOff.y + (this.portrait ? -0.4 : 0),
      10 - zoom * 0.5,
    );
    this.camera.fov = this.baseFov - zoom * 4;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(0, this.portrait ? -0.4 : 0, 0);
    if (outro > 0.001) {
      const a = this.camera.projectionMatrix.elements,
        b = this.ortho.projectionMatrix.elements,
        m = this.projMix.elements;
      for (let i = 0; i < 16; i++) m[i] = a[i] + (b[i] - a[i]) * outro;
      this.camera.projectionMatrix.copy(this.projMix);
      this.camera.projectionMatrixInverse.copy(this.projMix).invert();
    }
    const p = this.prism;
    p.u.uVisionRot.value = vRot;
    p.u.uServiceRot.value = sRot;
    p.setDive(sRot);
    p.scale.setScalar(this.portrait ? 2.7 : 4);
    p.update(elapsed);

    // how much of the view the unfolding light plane covers
    const z = 1 + Math.pow(sRot, 1.2) * 7,
      hw = (4 * this.camera.aspect) / z,
      hh = 4 / z;
    const span = hw * Math.abs(p.perp.x) + hh * Math.abs(p.perp.y);
    const reach = p.planeHalfWidth * Math.max(0.2, Math.sin((p.unfold * Math.PI) / 2));
    this.cover = Math.min(
      smooth01(1.05, 1.35, span > 0 ? reach / span : 0),
      smooth01(0.65, 0.85, sRot),
    );
    p.su.uCover.value = this.cover;

    this.media.update(t);
    this.wall.u.uTitle.value = title;
    this.wall.setWorks(wp, page);
    this.wall.update(t);
    this.grid.setScroll(pg * 0.1);
    this.mGrid.setScroll(pg);
    this.wordmark.material.uniforms.uA.value = this.A.get('wordmark');
    this.thumbs.update(idx, wVel, this.portrait);
    this.service.update(t, tIdx, sList, cgIn, cgView, cgFade);

    const dm = mIn - this.mVis;
    this.mBlur += (dm - this.mBlur) * 0.5;
    this.mVis += dm * 0.5;
    Object.assign(this.mix.uniforms.uMissionVis, { value: this.mVis });
    this.mix.uniforms.uMissionBlur.value = this.mBlur;
    this.mix.uniforms.uServiceVis.value = this.cover;

    const r = this.r;
    p.mesh.visible = false; // 1) scene without the glass
    r.setRenderTarget(this.rtMain);
    r.render(this.scene, this.camera);
    this.copy.uniforms.uTex.value = this.rtMain.texture;
    this.quad(this.copy, this.rtBack); // 2) what the glass sees
    p.mesh.visible = true; // 3) glass on top
    r.setRenderTarget(this.rtMain);
    r.autoClear = false;
    r.render(p, this.camera);
    r.autoClear = true;
    if (this.mVis > 0.002 || vRot > 0.002) {
      // light chapter + dive into the cut
      this.dive.copy(this.ortho);
      this.dive.zoom = z;
      this.dive.position.y = -0.15 * sRot;
      this.dive.updateProjectionMatrix();
      r.setRenderTarget(this.rtMission);
      r.render(this.mScene, outro > 0.5 ? this.dive : this.camera);
    }
    if (this.cover > 0.002 || sRot > 0.002 || vRot > 0.3) {
      r.setRenderTarget(this.rtService);
      r.render(this.service.scene, this.service.camera);
    }
    const thumbsOn = idx > 0.05 && idx < n + 0.95;
    if (thumbsOn || !this.thumbsClear) {
      r.setRenderTarget(this.rtThumbs);
      r.setClearColor(0, 0);
      r.clear();
      if (thumbsOn) r.render(this.tScene, this.camera);
      r.setClearColor(0, 1);
      this.thumbsClear = !thumbsOn;
    }
    this.quad(this.mix, this.rtMix);
    this.quad(this.thresh, this.rtBloomA);
    this.quad(this.blurH, this.rtBloomB);
    this.quad(this.blurV, this.rtBloomA);
    this.final.uniforms.uLoaded.value = this.A.get('loaded');
    this.final.uniforms.uThumbsA.value = 1 - Math.min(1, this.mVis * 3); // panels never sit on top of the light blade
    r.setRenderTarget(null);
    r.render(this.final.scene, this.final.cam);
  }
}
