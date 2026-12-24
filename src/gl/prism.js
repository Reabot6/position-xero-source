import * as THREE from 'three';
import { GLSL_CONST, GLSL_HASH, GLSL_ROT } from './util.js';
import { PrismMotion } from './prism-motion.js';

/* =====================================================================
   The X mark as a glass prism, built from two halves split along its
   diagonal. The glass is a custom shader: it samples a low-res copy of
   the scene behind it in screen space and pulls R/G/B apart along the
   surface normal (8 taps), frosts patchily from the flow noise, adds a
   GGX highlight and a fresnel reflection of a procedural studio cube.
   Before the service chapter the halves part and a shimmering light
   plane inside the cut unfolds until it covers the screen.
   ===================================================================== */

const W = 0.4333,
  H = 0.3764,
  DEPTH = 0.106;
function outline() {
  const t = W / 2,
    n = H / 2,
    i = 0.34 * W,
    s = 0.34 * H;
  const o = (t - i) / (2 * t - i),
    a = n - o * (2 * n - s),
    l = (n - s) / (2 * n - s),
    c = t - l * (2 * t - i);
  return [
    [-t, n],
    [-t + i, n],
    [0, a],
    [t - i, n],
    [t, n],
    [t, n - s],
    [c, 0],
    [t, -n + s],
    [t, -n],
    [t - i, -n],
    [0, -a],
    [-t + i, -n],
    [-t, -n],
    [-t, -n + s],
    [-c, 0],
    [-t, n - s],
  ];
}
function halfGeo(pts) {
  const sh = new THREE.Shape();
  sh.moveTo(...pts[0]);
  for (let k = 1; k < pts.length; k++) sh.lineTo(...pts[k]);
  sh.closePath();
  const bev = 0.019 * W;
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: DEPTH - bev * 2,
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev * 0.9,
    bevelSegments: 3,
    curveSegments: 8,
  });
  g.computeBoundingBox();
  const bb = g.boundingBox;
  g.translate(0, 0, -(bb.min.z + bb.max.z) / 2);
  const p = g.attributes.position,
    uv = g.attributes.uv;
  for (let k = 0; k < p.count; k++) uv.setXY(k, (p.getX(k) + W / 2) / W, (p.getY(k) + H / 2) / H);
  return g;
}
function edgeGeo(pts) {
  // silhouette lines of one half (front, back, and the depth edges)
  const e = DEPTH / 2,
    v = [];
  for (const z of [e, -e])
    for (let k = 0; k < pts.length; k++) {
      const a = pts[k],
        b = pts[(k + 1) % pts.length];
      v.push(a[0], a[1], z, b[0], b[1], z);
    }
  for (const p of pts) v.push(p[0], p[1], e, p[0], p[1], -e);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return g;
}
const perp = () => {
  const t = W / 2,
    n = H / 2,
    l = Math.hypot(n, t);
  return new THREE.Vector2(n / l, t / l);
};
function cutPlane() {
  // a quad lying in the diagonal cut, spanning the depth
  const t = (W / 2) * 1.15,
    n = (H / 2) * 1.15,
    d = (DEPTH / 2) * 1.35,
    nm = perp();
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([t, -n, -d, t, -n, d, -t, n, -d, -t, n, d], 3),
  );
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      [nm.x, nm.y, 0, nm.x, nm.y, 0, nm.x, nm.y, 0, nm.x, nm.y, 0],
      3,
    ),
  );
  g.setIndex([0, 1, 2, 2, 1, 3]);
  return g;
}

const VERT = /* glsl */ `
${GLSL_CONST}${GLSL_ROT}
uniform float uVisionRot, uServiceRot;
varying vec2 vUv; varying vec3 vNormal, vView;
void main(){
  vec3 p = position;
  float a = (uVisionRot * .12 + uServiceRot * .1) * HPI;   // presentation tilt keeps the cut facing camera
  p.xz = rot2(a) * p.xz;
  p.yz = rot2(uVisionRot * -.08 - uServiceRot * .05) * p.yz;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  vUv = uv; vNormal = normalMatrix * normal; vView = -mv.xyz;
}`;

const GLASS = /* glsl */ `
${GLSL_CONST}${GLSL_HASH}
uniform sampler2D uBack, uNoise; uniform vec2 uBackRes; uniform samplerCube uEnv;
uniform float uRough, uNoiseScale;
varying vec2 vUv; varying vec3 vNormal, vView;
float ggx(float nh, float r){ float a2 = r * r; a2 *= a2; float d2 = nh * nh; if (d2 <= 0.) return 0.; float q = d2 * (a2 - 1.) + 1.; return a2 / (PI * q * q); }
void main(){
  vec2 suv = gl_FragCoord.xy / uBackRes;
  vec4 n1 = texture2D(uNoise, vUv * uNoiseScale);
  vec4 n2 = texture2D(uNoise, vUv + (n1.xy - .5) * 2.);
  float rough = smoothstep(.3, .8, n2.y) * uRough;                 // patchy frost
  vec3 N = normalize(vNormal);
  vec2 bend = N.xy * (1. - N.z * .7);
  vec3 col = vec3(0.);
  for (int i = 0; i < 8; i++) {                                     // dispersion: R, G, B bent by different amounts
    float fi = float(i), slide = .01 + hash21(suv + fi * .2) * .012;
    vec2 sc = (vec2(hash21(suv + fi * .1), hash21(suv + fi * .2)) - .5) * rough * .3 + suv;
    col += vec3(texture2D(uBack, sc - bend * (.1 + slide)).r,
                texture2D(uBack, sc - bend * (.1 + slide * 2.)).g,
                texture2D(uBack, sc - bend * (.1 + slide * 4.)).b) * .9;
  }
  col /= 8.;
  vec3 V = normalize(vView), L = normalize(vec3(-1., .8, -1.)), Hh = normalize(V + L);
  col += ggx(dot(N, Hh), .003 + rough * .4);
  float d = dot(V, N), F = .1 + .9 * pow(1. - d, 5.);
  vec3 env = textureCube(uEnv, reflect(V, N)).rgb;
  col += mix(col, env, F * .9) * (1. - F) + env * .06;
  gl_FragColor = vec4(col * 1.2, 1.);
}`;

const LIGHT = /* glsl */ `
${GLSL_HASH}
uniform sampler2D uScene, uNoise; uniform vec2 uRes; uniform float uSplit, uCover;
varying vec2 vUv;
vec2 lens(vec2 r, float a){ return r * (1. - a * dot(r, r)); }
void main(){
  vec2 full = gl_FragCoord.xy / uRes;
  vec2 uv = mix(vUv, full, pow(uCover, .2));
  vec4 h1 = texture2D(uNoise, vUv), h2 = texture2D(uNoise, vUv * .3 + h1.xy * (2.3 + hash21(full) * .2));
  vec3 shimmer = pow(h2.xyz, vec3(.8)) * (1.25 + uSplit * 1.1) + .08;   // holographic light in the cut
  vec3 col = shimmer;
  if (uCover > .001) {                       // only once the light owns the screen: dissolve to the next scene
    float inv = 1. - uCover; vec3 s = vec3(0.);
    for (int i = 0; i < 5; i++) {
      float pw = inv * 5. + float(i) / 5. * .2 * inv; vec2 w = uv + (h2.xy - .5) * inv - .5;
      s += vec3(texture2D(uScene, lens(w, pw) + .5).r, texture2D(uScene, lens(w, 1.05 * pw) + .5).g, texture2D(uScene, lens(w, 1.1 * pw) + .5).b);
    }
    s = s / 5. * (1. + inv * 3.) * mix(.5 + shimmer, vec3(1.), uCover);
    col = mix(shimmer, s, smoothstep(0., smoothstep(0., 1., h2.z), -h2.y + uCover * 2.));
  }
  gl_FragColor = vec4(col, smoothstep(.05, .35, uSplit));
}`;

const sm = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export class Prism extends THREE.Group {
  constructor({ noise, env, reducedMotion = false }) {
    super();
    const pts = outline(),
      up = pts.slice(0, 9),
      lo = [...pts.slice(8), pts[0]];
    this.u = {
      uBack: { value: null },
      uBackRes: { value: new THREE.Vector2(1, 1) },
      uNoise: { value: noise },
      uEnv: { value: env },
      uRough: { value: 0.1 },
      uNoiseScale: { value: 9 },
      uVisionRot: { value: 0 },
      uServiceRot: { value: 0 },
    };
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: GLASS,
      uniforms: this.u,
      transparent: true,
    });
    this.gUp = halfGeo(up);
    this.gLo = halfGeo(lo);
    this.mesh = new THREE.Group();
    this.mesh.scale.setScalar(3);
    this.hUp = new THREE.Mesh(this.gUp, this.mat);
    this.hLo = new THREE.Mesh(this.gLo, this.mat);
    this.hUp.renderOrder = this.hLo.renderOrder = 101;
    this.mesh.add(this.hUp, this.hLo);
    this.add(this.mesh);

    // outline version for the light scene: depth-only faces + white edges + the light plane
    this.outline = new THREE.Group();
    const mask = new THREE.ShaderMaterial({
      vertexShader: VERT,
      uniforms: this.u,
      transparent: true,
      fragmentShader: 'void main(){ gl_FragColor = vec4(.8431,.8588,.8627,0.); }',
    });
    const line = new THREE.LineBasicMaterial({ color: 0xffffff });
    const mk = (geo, pts2) => {
      const g = new THREE.Group();
      g.scale.setScalar(3);
      const m = new THREE.Mesh(geo, mask);
      m.renderOrder = 10;
      const l = new THREE.LineSegments(edgeGeo(pts2), line);
      l.renderOrder = 11;
      g.add(m, l);
      return g;
    };
    this.oUp = mk(this.gUp, up);
    this.oLo = mk(this.gLo, lo);
    this.su = {
      uScene: { value: null },
      uNoise: { value: noise },
      uRes: { value: new THREE.Vector2(1, 1) },
      uSplit: { value: 0 },
      uCover: { value: 0 },
    };
    this.plane = new THREE.Mesh(
      cutPlane(),
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: LIGHT,
        uniforms: { ...this.u, ...this.su },
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        depthTest: false,
      }),
    );
    this.plane.renderOrder = 12;
    this.plane.scale.setScalar(3);
    this.outline.add(this.oUp, this.oLo, this.plane);

    this.scale.setScalar(4);
    this.position.set(0, -0.15, 0);
    this.euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this.motion = new PrismMotion({ reducedMotion });
    this.dive = 0;
    this.split = 0;
    this.unfold = 0;
    this.planeHalfWidth = 0;
    this.perp = perp();
    this.diag = new THREE.Vector3(this.perp.y, -this.perp.x, 0).normalize();
    this.qUnfold = new THREE.Quaternion();
  }
  setDive(v) {
    this.dive = Math.max(0, Math.min(1, v));
  }
  hover(x, y, seconds) {
    this.motion.pointerMove(x, y, seconds);
  }
  resetPointer() {
    this.motion.resetPointer();
  }
  update(dt) {
    const { yaw, pitch } = this.motion.update(dt, this.dive);
    this.euler.set(pitch, yaw, 0, 'YXZ');
    this.mesh.quaternion.setFromEuler(this.euler);

    const s = this.dive,
      gap = sm(0, 0.45, s) * 0.085 + Math.pow(sm(0.4, 1, s), 1.5) * 1.15;
    this.split = sm(0, 0.45, s);
    this.hUp.position.set(this.perp.x * gap, this.perp.y * gap, 0);
    this.hLo.position.set(-this.perp.x * gap, -this.perp.y * gap, 0);
    const c = sm(0.35, 1, s),
      depth = 3 * (1 + c * 40),
      wide = 3 * (1 + c * 1.5);
    this.plane.scale.set(wide, wide, depth);
    this.unfold = sm(0.45, 0.85, s);
    this.qUnfold.setFromAxisAngle(this.diag, (this.unfold * Math.PI) / 2);
    this.planeHalfWidth = 0.0716 * depth * this.scale.x;
    this.outline.position.copy(this.position);
    this.outline.scale.copy(this.scale);
    // Rotate the entire outline assembly, including its split offsets,
    // in the same coordinate system as the glass assembly.
    this.outline.quaternion.copy(this.mesh.quaternion);
    this.plane.quaternion.copy(this.qUnfold);
    this.oUp.position.set(this.perp.x * gap * 3, this.perp.y * gap * 3, 0);
    this.oLo.position.set(-this.perp.x * gap * 3, -this.perp.y * gap * 3, 0);
    this.su.uSplit.value = this.split;
    this.plane.visible = this.split > 0.02; // nothing of the cut shows while the halves are sealed
  }
}
