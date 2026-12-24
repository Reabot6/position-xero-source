import * as THREE from 'three';
import { TargetPass, GLSL_CONST, GLSL_HASH, GLSL_ROT, GLSL_HSV, frustumSpan } from './util.js';

/* =====================================================================
   Tile wall: a quadtree of thin boxes bent onto a half cylinder behind
   the mark. Each tile shows one of three noise-driven patterns, glitches
   (UV shift / black-out), tiles the XERO wordmark, burns in a WORKS type
   field during the work intro and carries a blurred glow of the current
   project while the work section runs.
   ===================================================================== */

function tileGeometry(maxDepth = 4) {
  const box = new THREE.BoxGeometry(1, 1, 0.005, 2, 2, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = box.index;
  g.setAttribute('position', box.attributes.position);
  g.setAttribute('normal', box.attributes.normal);
  g.setAttribute('uv', box.attributes.uv);
  const P = [],
    S = [],
    ID = [],
    D = [];
  const split = (x, y, s, d) => {
    if (d >= maxDepth || (d === maxDepth - 1 && Math.random() < 0.5)) {
      P.push(x, y, 0);
      S.push(s, s);
      ID.push(Math.random(), Math.random(), Math.random(), Math.random());
      D.push(d);
      return;
    }
    const q = s / 4;
    split(x - q, y - q, s / 2, d + 1);
    split(x + q, y - q, s / 2, d + 1);
    split(x - q, y + q, s / 2, d + 1);
    split(x + q, y + q, s / 2, d + 1);
  };
  split(0, 0, 1, 1);
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(P), 3));
  g.setAttribute('iScale', new THREE.InstancedBufferAttribute(new Float32Array(S), 2));
  g.setAttribute('iId', new THREE.InstancedBufferAttribute(new Float32Array(ID), 4));
  g.setAttribute('iDepth', new THREE.InstancedBufferAttribute(new Float32Array(D), 1));
  g.instanceCount = D.length;
  return g;
}

const VERT = /* glsl */ `
${GLSL_CONST}${GLSL_HASH}${GLSL_ROT}
attribute vec3 iPos; attribute vec2 iScale; attribute vec4 iId; attribute float iDepth;
uniform vec3 uScale; uniform sampler2D uPointer;
uniform float uShift, uShiftPower, uShiftHash, uBlack, uBlackHash, uSelect;
uniform float uScroll, uPage, uAspect, uW1Aspect, uW2Aspect, uTitle;
varying vec2 vUv, vGlobal, vScreen, vW1, vW2, vTitleUv;
varying float vWorks, vBlack, vSelect, vSide, vEmit;
varying vec4 vId;

vec2 cover(vec2 uv, float a) {
  if (uAspect < a) uv.x = (uv.x - .5) * (uAspect / a) + .5; else uv.y = (uv.y - .5) / (uAspect / a) + .5;
  return uv;
}

void main(){
  vec3 p = position;
  p.xy *= (1. - .003 * pow(2., iDepth)) * iScale;      // seams between tiles grow with depth
  vec3 local = p;

  // tile centre on screen (pointer wake + sweep)
  vec4 c = projectionMatrix * modelViewMatrix * vec4(iPos * uScale, 1.);
  vec2 tileUv = c.xy / c.w * .5 + .5;
  vEmit = length(texture2D(uPointer, tileUv).xy);

  // project art sweeps in from the left as the section scrolls
  vWorks = smoothstep(0., .3, -tileUv.x + uScroll * 6.4) * smoothstep(1., .9, uScroll);
  vSelect = step(.5, uSelect);

  // bend the flat -0.5..0.5 layout onto a half cylinder of radius span/2
  p += iPos;
  vec3 flatW = (local + iPos) * vec3(uScale.xy, 1.);
  float th = p.x * PI;
  vec3 b = vec3(0., p.y * uScale.y * 1.5, -uScale.x * .5 + p.z);
  b.xz = rot2(th) * b.xz;   // +x of the layout maps to the right-hand wall
  gl_Position = projectionMatrix * modelViewMatrix * vec4(b, 1.);

  vSide = abs(normal.z);
  vUv = uv; vId = iId;
  vGlobal = iPos.xy + .5 + (uv - .5) * iScale;
  vec4 s = projectionMatrix * modelViewMatrix * vec4(flatW * .5, 1.);
  vScreen = s.xy / s.w * .5 + .5;

  // glitch: quantised per-tile UV shift and black-out states
  float sh = floor(uShiftHash * 5.) / 5.;
  vec2 us = vec2(hash21(iId.xy + sh), hash21(iId.xy + sh + 10.)) - .5;
  us *= uShiftPower * step(hash21(iId.xy + sh), uShift);
  vScreen += us;
  vBlack = step(hash21(iId.xy + floor(uBlackHash * 5.) / 5.), uBlack);

  // WORKS type field: 4x4 atlas, 6 cells across the screen, slight tilt
  vec2 wt = vScreen - .5; wt.x *= uAspect; wt = rot2(-.05) * wt;
  float cw = uAspect / 6.; wt /= vec2(cw * 4., cw / 2.909 * 4.);
  wt.x += uTitle * .12; vTitleUv = wt + .5;

  // outgoing project slides left, incoming from the right
  vec2 ws = vec2(0., hash21(iId.yz) - .5);
  vW1 = cover(vScreen - us - ws * pow(uPage, 2.) - vec2(uPage * .5, 0.), uW1Aspect);
  vW2 = cover(vScreen - us - ws * pow(1. - uPage, 2.) + vec2((1. - uPage) * .5, 0.), uW2Aspect);
}`;

const FRAG = /* glsl */ `
${GLSL_CONST}${GLSL_HASH}${GLSL_HSV}
uniform float uTime; uniform vec2 uRes;
uniform sampler2D uLogo, uPatA, uPatB, uW1, uW2, uTitleTex;
uniform float uLogoMode, uPage, uW1On, uW2On, uTitle;
varying vec2 vUv, vGlobal, vScreen, vW1, vW2, vTitleUv;
varying float vWorks, vBlack, vSelect, vSide, vEmit;
varying vec4 vId;
void main(){
  vec4 o = vec4(0., 0., 0., 1.);
  vec2 frag = gl_FragCoord.xy / uRes;
  float band = smoothstep(.1, .3, uTitle) * smoothstep(1., .9, uTitle);

  o.rgb = mix(texture2D(uPatA, vScreen).rgb, texture2D(uPatB, vScreen).rgb, vSelect);
  o.rgb *= (1. - band * .5) * (1. - vBlack);

  // XERO wordmark, three tiling modes picked at random on every glitch beat
  const float WA = 1204. / 250.;
  vec2 lu;
  if (uLogoMode < .5) {
    lu = vGlobal - .5; lu.y *= WA; lu += .5;
    vec2 t = lu * 2.; t.x += sin(floor(t.y) * 3. + uTime) * .1; lu = fract(t) * 1.3;
  } else if (uLogoMode < 1.5) {
    lu = (vGlobal - .5) * vec2(1.1, WA * 1.1) + .5;
    vec2 t = lu; t.x += uTime * .05 * sign(floor(t.y)); lu = fract(t);
    if (abs(floor(t.y)) < .5) lu = vec2(0.);
  } else {
    lu = vUv - .5; lu.x /= WA; lu += .5;
    lu.y = fract(lu.y - uTime * .5 * vId.x);
    lu = (lu - .5) * (1.3 + vId.z * 5.) + .5; lu.x -= .38;
    if (lu.x > .23 || lu.x < 0. || lu.y > 1. || lu.y < 0. || vId.y < 0.) lu = vec2(0.);
  }
  vec4 logo = texture2D(uLogo, lu);
  o.rgb += step(.5, logo.a) * step(0., lu.y) * step(lu.y, 1.) * .2 * (1. - band);

  // project art, wiped across between neighbours, saturated
  vec3 t1 = texture2D(uW1, vW1).rgb * uW1On, t2 = texture2D(uW2, vW2).rgb * uW2On;
  float bw = .03;
  vec3 w = mix(t1, t2, smoothstep(frag.x - bw, frag.x + bw, uPage * (1. + bw * 2.) - bw)) * .85;
  w *= mix(1., hash21(gl_FragCoord.xy / 1000.), .1);
  vec3 hsv = rgb2hsv(w); w = hsv2rgb(vec3(hsv.x, hsv.y * 2., hsv.z));
  o.rgb = mix(o.rgb, w, vWorks);

  o.rgb *= smoothstep(1.9, .1, length(vUv - .5));
  o.rgb += texture2D(uTitleTex, vTitleUv).a * band * .45;
  float dots = smoothstep(.5, .2, length(fract(vGlobal * 414.) - .5));
  o.rgb *= mix(dots, 1., .6) * .9;
  o.rgb *= smoothstep(.55, .05, length(vGlobal - .5));

  // faces carry the pattern; box sides light up in the cursor wake
  o.rgb *= vSide;
  o.rgb *= 1. + min(vEmit * 2.2, 1.4);
  o.rgb += (1. - vSide) * .9 * vEmit * (.08 + vWorks);
  gl_FragColor = vec4(o.rgb * .5, 1.);
}`;

const PATTERNS = [
  [
    `o = vec3(smoothstep(.5,1.,n.x), smoothstep(.2,1.,n.y), smoothstep(0.,1.,n.z)) * vec3(.10,.66,.90);`,
    0.3,
    { black: 0, blackRnd: 0, shift: 0 },
  ],
  [`o = vec3(step(.5, fract(n.w * 9.)));`, 0.8, { black: 0, blackRnd: 0.5, shift: 0.5 }],
  [
    `o = vec3(.020,.027,.039); o = mix(o, vec3(.18,.902,1.), smoothstep(.42,.92,n.w)); o = mix(o, vec3(1.,.416,.122), smoothstep(.82,1.,n.y));`,
    0.8,
    { black: 0, blackRnd: 0.5, shift: 0.5 },
  ],
];

export class Wall {
  constructor(renderer, { noise, logo, title, pointer, media, mobile }) {
    this.media = media;
    this.patterns = PATTERNS.map(([body, ratio, params]) => {
      const p = new TargetPass(renderer, {
        width: 256,
        height: 256,
        uniforms: { uNoise: { value: noise } },
        fragmentShader: `uniform sampler2D uNoise; varying vec2 vUv; void main(){ vec4 n = texture2D(uNoise, vUv); vec3 o; ${body} gl_FragColor = vec4(o, 1.); }`,
      });
      p.ratio = ratio;
      p.params = params;
      return p;
    });
    this.cur = 2;
    this.next = 1;
    this.u = {
      uTime: { value: 0 },
      uScale: { value: new THREE.Vector3(14.8, 14.8, 1) },
      uRes: { value: new THREE.Vector2(1, 1) },
      uAspect: { value: 16 / 9 },
      uPointer: { value: pointer },
      uPatA: { value: this.patterns[2].texture },
      uPatB: { value: this.patterns[1].texture },
      uSelect: { value: 0 },
      uShift: { value: 0 },
      uShiftPower: { value: 0 },
      uShiftHash: { value: 0 },
      uBlack: { value: 0 },
      uBlackHash: { value: 0 },
      uLogo: { value: logo },
      uLogoMode: { value: 0 },
      uTitleTex: { value: title },
      uTitle: { value: 0 },
      uScroll: { value: 0 },
      uPage: { value: 0 },
      uW1: { value: media.works[0].blur },
      uW2: { value: media.works[0].blur },
      uW1On: { value: 0 },
      uW2On: { value: 0 },
      uW1Aspect: { value: 16 / 9 },
      uW2Aspect: { value: 16 / 9 },
    };
    this.mesh = new THREE.Mesh(
      tileGeometry(mobile ? 3 : 4),
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: this.u,
        side: THREE.DoubleSide,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1000;
    this.at = { pattern: 1.5, black: 1, shift: 0.5 };
    this.anim = {
      shift: { from: 0, to: 0, t0: 0, d: 0.8 },
      sh: { from: 0, to: 0, t0: 0, d: 0.3 },
      bh: { from: 0, to: 0, t0: 0, d: 0.3 },
    };
  }
  resize(w, h, cam) {
    const s = frustumSpan(cam);
    this.u.uScale.value.set(s, s, 1);
    this.u.uRes.value.set(w, h);
    this.u.uAspect.value = w / h;
    for (const p of this.patterns) p.setSize(w * 0.5 * p.ratio, h * 0.5 * p.ratio);
  }
  setWorks(progress, page) {
    const m = this.media,
      n = Math.floor(page),
      f = page - n;
    const a = Math.min(m.count - 1, Math.max(0, n - 1)),
      b = Math.min(m.count - 1, Math.max(0, n));
    Object.assign(this.u.uScroll, { value: progress });
    this.u.uPage.value = f;
    this.u.uW1.value = m.works[a].blur;
    this.u.uW2.value = m.works[b].blur;
    this.u.uW1On.value = n >= 1 ? 1 : 0;
    this.u.uW2On.value = page >= 0.001 ? 1 : 0;
    this.u.uW1Aspect.value = m.works[a].aspect;
    this.u.uW2Aspect.value = m.works[b].aspect;
  }
  update(t) {
    const u = this.u;
    u.uTime.value = t;
    this.patterns[this.cur].render(t);
    this.patterns[this.next].render(t);
    if (t >= this.at.pattern) {
      // swap pattern
      this.cur = this.next;
      let n = Math.floor(Math.random() * 3);
      if (n === this.cur) n = (n + 1) % 3;
      this.next = n;
      u.uPatA.value = this.patterns[this.cur].texture;
      u.uPatB.value = this.patterns[this.next].texture;
      u.uSelect.value = 0;
      setTimeout(() => {
        u.uSelect.value = 1;
      }, 16);
      this.at.pattern = t + 1 + Math.random();
    }
    const pp = this.patterns[this.next].params;
    if (t >= this.at.black) {
      u.uBlack.value = pp.black + Math.random() * pp.blackRnd;
      this.anim.bh = { from: u.uBlackHash.value, to: Math.random(), t0: t, d: 0.3 };
      u.uLogoMode.value = Math.floor(Math.random() * 3);
      this.at.black = t + 1 + Math.random();
    }
    if (t >= this.at.shift) {
      u.uShift.value = pp.shift;
      this.anim.shift = { from: u.uShiftPower.value, to: Math.random(), t0: t, d: 0.8 };
      this.anim.sh = { from: u.uShiftHash.value, to: Math.random(), t0: t, d: 0.3 };
      this.at.shift = t + 0.1 + Math.random() * 5;
    }
    const ev = (a) => {
      const k = Math.min(1, (t - a.t0) / a.d);
      return a.from + (a.to - a.from) * (1 - Math.pow(1 - k, 3));
    };
    u.uShiftPower.value = ev(this.anim.shift);
    u.uShiftHash.value = ev(this.anim.sh);
    u.uBlackHash.value = ev(this.anim.bh);
  }
}

/* =====================================================================
   Construction grid: fine lines + crosshair marks, bent on the same
   cylinder as the wall (or flat, for the light chapters).
   ===================================================================== */
const GRID_VERT = /* glsl */ `
${GLSL_CONST}
uniform vec3 uScale; uniform float uCyl; varying vec2 vUv;
void main(){
  vec3 p = position, o;
  if (uCyl > .5) { float th = p.x * PI; o = vec3(sin(th) * .5 * uScale.x, p.y * uScale.y * 1.5, -cos(th) * .5 * uScale.x) * .985; }
  else o = vec3(p.x * uScale.x, p.y * uScale.y, 0.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(o, 1.); vUv = uv;
}`;
export class Grid {
  constructor({ dark = false, cylinder = true } = {}) {
    this.group = new THREE.Group();
    this.u = {
      uScale: { value: new THREE.Vector3(14.8, 14.8, 1) },
      uCyl: { value: cylinder ? 1 : 0 },
      uGrid: { value: new THREE.Vector2(64, 64) },
      uScroll: { value: 0 },
      uColor: { value: new THREE.Color(dark ? 0x000000 : 0xffffff) },
      uAlpha: { value: dark ? 0.1 : 0.5 },
    };
    const mat = (frag) =>
      new THREE.ShaderMaterial({
        vertexShader: GRID_VERT,
        fragmentShader: frag,
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
      });
    const lines = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1, 64, 64),
      mat(/* glsl */ `
      uniform vec2 uGrid; uniform float uScroll, uAlpha; uniform vec3 uColor; varying vec2 vUv;
      void main(){ vec2 g = vUv * uGrid; g.y -= uScroll * 1.5; vec2 c = abs(fract(g) - .5);
        float l = max(smoothstep(.46, .5, c.x), smoothstep(.46, .5, c.y)); gl_FragColor = vec4(uColor, uAlpha * l * .2); }`),
    );
    const marks = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1, 8, 8),
      mat(/* glsl */ `
      uniform vec3 uColor; uniform float uScroll; varying vec2 vUv;
      void main(){ vec2 p = fract(vUv * 9. + vec2(0., uScroll * .1)) - .5;
        float h = smoothstep(.003, .0015, abs(p.y)) * step(abs(p.x), .028);
        float v = smoothstep(.003, .0015, abs(p.x)) * step(abs(p.y), .028);
        gl_FragColor = vec4(uColor, max(h, v) * .3); }`),
    );
    lines.renderOrder = -999;
    marks.renderOrder = -998;
    lines.frustumCulled = marks.frustumCulled = false;
    this.group.add(lines, marks);
  }
  resize(cam) {
    const s = frustumSpan(cam);
    this.u.uScale.value.set(s, s, 1);
  }
  setScroll(v) {
    this.u.uScroll.value = v;
  }
}
