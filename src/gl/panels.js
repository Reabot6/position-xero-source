import * as THREE from 'three';
import { GLSL_CONST, GLSL_ROT, frustumSpan } from './util.js';
import { Grid } from './wall.js';

/* =====================================================================
   Work thumbnails: thin 16:9 LED sheets, each wrapped on a gentle
   cylinder so the face bows toward the camera. They ride a descending
   spiral (one panel per scroll step); content sits "behind the glass"
   with chromatic lens sampling, parallax, a recess shadow and a sheen.
   ===================================================================== */
const HW = 3.9731,
  HH = 2.2349;
function sheet() {
  const g = new THREE.BoxGeometry(HW * 2, HH * 2, 0.1947, 56, 32, 1);
  g.computeBoundingBox();
  const b = g.boundingBox,
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++)
    uv.setXY(
      i,
      (p.getX(i) - b.min.x) / (b.max.x - b.min.x),
      (p.getY(i) - b.min.y) / (b.max.y - b.min.y),
    );
  return g;
}
const THUMB_VERT = /* glsl */ `
uniform float uTexAspect;
varying vec2 vUv, vMesh; varying vec3 vN, vV;
void main(){
  vec3 p = position, n = normal;
  p.z *= .25;
  const float R = 21.1;
  float a = p.x / R, ca = cos(a), sa = sin(a), rr = R + p.z;
  p = vec3(sa * rr, p.y, ca * rr - R);
  p.z += R * (1. - cos(${HW.toFixed(4)} / R)) * .55;
  n = vec3(ca * n.x + sa * n.z, n.y, ca * n.z - sa * n.x);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  vMesh = uv;
  vec2 t = uv; const float MA = 16. / 9.;             // contain-fit the artwork
  if (uTexAspect > MA) t.y = (t.y - .5) * (uTexAspect / MA) + .5; else t.x = (t.x - .5) / (uTexAspect / MA) + .5;
  vUv = t; vN = normalize(normalMatrix * n); vV = normalize(-mv.xyz);
}`;
const THUMB_FRAG = /* glsl */ `
uniform sampler2D uTex; uniform float uAlpha, uVel, uPhoto, uParallax;
varying vec2 vUv, vMesh; varying vec3 vN, vV;
vec2 lens(vec2 r, float a){ return r * (1. - a * dot(r, r)); }
void main(){
  float facing = abs(dot(vN, vV));
  vec2 off = -vN.xy * .5 * smoothstep(.8, 1., 1. - facing);
  vec2 across = (vV - vN * dot(vV, vN)).xy;
  vec2 c = vUv - .5;
  c *= mix(1.3, .88, uPhoto); c.x *= mix(.9, 1., uPhoto);
  c.x += uVel * .15;
  c -= across * uParallax * uPhoto;                      // content sits behind the glass
  vec3 col = vec3(0.);
  for (int i = 0; i < 4; i++) {
    float b = .1 + float(i) / 4. * .03;
    col += vec3(texture2D(uTex, lens(c, b + .10) + .5 + off).r,
                texture2D(uTex, lens(c, b + .12) + .5 + off * 1.01).g,
                texture2D(uTex, lens(c, b + .14) + .5 + off * 1.02).b);
  }
  col /= 4.;
  col *= smoothstep(.9, .49, length(vMesh - .5));
  col = mix(col, vec3(smoothstep(0., .2, vV.x)), .05);
  vec2 e = vMesh - .5, q = abs(e + across * .42);
  col *= mix(1., .58 + .42 * smoothstep(.5, .28, max(q.x, q.y)), uPhoto);   // recess wall
  float sw = dot(normalize(e + 1e-5), normalize(across + 1e-5));
  col += pow(1. - facing, 2.5) * smoothstep(.15, 1., sw) * .11 * uPhoto;    // front-glass sheen
  vec2 d = abs((vMesh - .5) * vec2(${(HW * 2).toFixed(4)}, ${(HH * 2).toFixed(4)})) - (vec2(${HW}, ${HH}) - .05);
  float sd = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .05;
  gl_FragColor = vec4(col, uAlpha * smoothstep(.012, -.012, sd));
}`;

export class Thumbs {
  constructor(media) {
    this.media = media;
    this.group = new THREE.Group();
    this.group.position.y = 0.05;
    const geo = sheet();
    this.screens = media.works.map((w, i) => {
      const m = new THREE.Mesh(
        geo,
        new THREE.ShaderMaterial({
          vertexShader: THUMB_VERT,
          fragmentShader: THUMB_FRAG,
          transparent: true,
          depthWrite: false,
          side: THREE.FrontSide,
          uniforms: {
            uTex: { value: w.tex },
            uTexAspect: { value: w.aspect },
            uAlpha: { value: 0 },
            uVel: { value: 0 },
            uPhoto: { value: 0 },
            uParallax: { value: 0.055 },
          },
        }),
      );
      m.visible = false;
      this.group.add(m);
      return m;
    });
  }
  update(index, vel, portrait) {
    const n = this.screens.length,
      fin = Math.min(1, index * 2),
      fout = Math.min(1, (n + 1 - index) * 2);
    this.screens.forEach((m, i) => {
      const a = i + 1 - index,
        d = Math.abs(a),
        al = (1 - THREE.MathUtils.smoothstep(d, 0.8, 2.5)) * fin * fout;
      m.visible = al > 0.004;
      if (!m.visible) return;
      m.position.set(Math.sin(a) * 11, -a, Math.cos(a) * 5 - 6);
      m.rotation.y = a * 0.6;
      m.scale.setScalar((0.9 + 0.2 * (1 - Math.min(1, d))) * (portrait ? 0.62 : 1));
      if (portrait) m.position.x *= 0.7;
      const u = m.material.uniforms;
      u.uAlpha.value = al;
      u.uVel.value = vel;
      u.uPhoto.value = this.media.works[i].photo ? 1 : 0;
    });
  }
}

/* =====================================================================
   Service scene: its own camera and black room. Three panels (web,
   search, the Cognexa reel) sit on a sine-curled wall that straightens
   as the chapter enters; a ghost "SERVICES" type band burns across it.
   The Cognexa panel peels left-to-right into a full-screen quad.
   ===================================================================== */
const SVC_VERT = /* glsl */ `
${GLSL_CONST}
uniform float uId, uScroll, uIn, uCgIn, uCgView, uCanvasA, uVideoA; uniform vec3 uScale;
varying vec2 vUv, vLocal;
vec2 coverUv(vec2 uv, float ca, float va){ vec2 t = uv - .5; if (ca > va) t.y *= va / ca; else t.x *= ca / va; return t + .5; }
void main(){
  float x = uId - (uScroll - 1.);
  vec2 l = position.xy * .3; l.x *= 16. / 9. * .85; l.x += x * .95; l.x -= .05 * (1. - uCgIn);
#ifndef COGNEXA
  l.x -= uCgView * .5;
#endif
  float th = l.x * PI + (1. - uIn) * 8. - uCgIn * 2.;
  float wave = 4. * uIn * (1. - uCgIn);
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(l.x * uScale.x, l.y * uScale.y, -sin(th) * wave, 1.);
  vUv = uv; vLocal = uv - .5;
#ifdef COGNEXA
  float w = smoothstep(0., 1., -uv.x * .3 + uCgView * 1.3);   // per-vertex peel to fullscreen
  clip = mix(clip, vec4(position.xy * 2., 0., 1.), w);
  vUv = mix(vUv, coverUv(uv, uCanvasA, uVideoA), w);
#endif
  gl_Position = clip;
}`;
const SVC_FRAG = /* glsl */ `
uniform sampler2D uTex; uniform float uIn, uCgFade; varying vec2 vUv, vLocal;
void main(){
  vec3 c = texture2D(uTex, vUv).rgb;
#ifndef COGNEXA
  c *= smoothstep(1., .3, length(vLocal));
#else
  c *= 1. - uCgFade;
#endif
  gl_FragColor = vec4(c * .7, smoothstep(.5, 1., uIn));
}`;
const GHOST_VERT = /* glsl */ `
${GLSL_CONST}
uniform vec3 uScale; uniform float uIn, uCgIn; varying vec2 vUv;
void main(){
  vec2 l = vec2(position.x * 1.4, position.y);
  float th = l.x * PI + (1. - uIn) * 8. - uCgIn * 2.;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(l.x * uScale.x, l.y * uScale.y * 1.7, -sin(th) * 4. * uIn * (1. - uCgIn), 1.);
  vUv = uv;
}`;
const GHOST_FRAG = /* glsl */ `
uniform sampler2D uTitle, uEcho; uniform float uTime, uScroll, uIn, uCgIn; varying vec2 vUv;
void main(){
  vec2 t = vUv * vec2(1.1, 4.5); t.x += uScroll * .2 + uTime * .015; t = vec2(fract(t.x) * 1.1, fract(t.y));
  float g = texture2D(uTitle, t).a * mix(.8, 0., uIn);         // entrance-only type band
  vec3 c = texture2D(uEcho, vec2((vUv.x - .5) * .7 + .5, vUv.y)).rgb * (1. - vUv.x) * .4 + g;
  gl_FragColor = vec4(c * (1. - uCgIn * .92), 1.);
}`;

export class ServiceScene {
  constructor(media, { title }) {
    this.media = media;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    this.camera.position.set(0, 0, 10);
    this.shared = {
      uScroll: { value: 0.5 },
      uIn: { value: 0 },
      uCgIn: { value: 0 },
      uCgView: { value: 0 },
      uCgFade: { value: 0 },
      uScale: { value: new THREE.Vector3(14.8, 8.3, 1) },
    };
    this.panels = media.service.map((s, i) => {
      const cg = i === 2;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1, 16, 8),
        new THREE.ShaderMaterial({
          vertexShader: SVC_VERT,
          fragmentShader: SVC_FRAG,
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
          defines: cg ? { COGNEXA: 1 } : {},
          uniforms: {
            uId: { value: i },
            uTex: { value: s.tex },
            uCanvasA: { value: 16 / 9 },
            uVideoA: { value: 16 / 9 },
            ...this.shared,
          },
        }),
      );
      m.renderOrder = cg ? 5 : 2;
      m.frustumCulled = false;
      this.scene.add(m);
      return m;
    });
    this.ghostU = {
      uTitle: { value: title },
      uEcho: { value: media.service[0].blur },
      uTime: { value: 0 },
      uScroll: this.shared.uScroll,
      uIn: this.shared.uIn,
      uCgIn: this.shared.uCgIn,
      uScale: this.shared.uScale,
    };
    this.ghost = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1, 64, 1),
      new THREE.ShaderMaterial({
        vertexShader: GHOST_VERT,
        fragmentShader: GHOST_FRAG,
        uniforms: this.ghostU,
        depthWrite: false,
      }),
    );
    this.ghost.frustumCulled = false;
    this.scene.add(this.ghost);
    this.grid = new Grid({ dark: false, cylinder: true });
    this.grid.u.uGrid.value.set(75, 50);
    this.scene.add(this.grid.group);
  }
  resize(w, h) {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const s = frustumSpan(this.camera);
    this.shared.uScale.value.set(s, s, 1);
    this.grid.resize(this.camera);
    for (const p of this.panels) p.material.uniforms.uCanvasA.value = w / h;
  }
  update(t, scroll, sin, cgIn, cgView, cgFade) {
    const s = this.shared;
    s.uScroll.value = Math.min(3, scroll);
    s.uIn.value = sin;
    s.uCgIn.value = cgIn;
    s.uCgView.value = cgView;
    s.uCgFade.value = cgFade;
    this.ghostU.uTime.value = t;
    this.ghostU.uEcho.value =
      this.media.service[Math.max(0, Math.min(2, Math.round(scroll - 1)))].blur;
    this.grid.setScroll(t * 0.01 + scroll * 0.3);
  }
}
