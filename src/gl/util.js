import * as THREE from 'three';

/* ---------- damped values: set(key, target, rate) returns the smoothed value ---------- */
export class Lerper {
  constructor() {
    this.m = new Map();
  }
  set(k, target, rate = 1) {
    let v = this.m.get(k);
    if (!v) {
      v = { cur: target, target, rate, vel: 0 };
      this.m.set(k, v);
    }
    v.target = target;
    v.rate = rate;
    return v.cur;
  }
  get(k) {
    return this.m.get(k)?.cur ?? 0;
  }
  velocity(k) {
    return this.m.get(k)?.vel ?? 0;
  }
  update(dt) {
    for (const v of this.m.values()) {
      v.vel = v.target - v.cur;
      v.cur += v.vel * Math.min(1, dt * 10 * v.rate);
    }
  }
}

/* ---------- tweened values with promises (loading reveal, section zooms) ---------- */
export function sigmoidEase(k = 6) {
  const norm = (1 + Math.exp(-k)) / (1 - Math.exp(-k));
  return (t) => {
    const x = 2 * t - 1;
    return (((1 - Math.exp(-k * x)) / (1 + Math.exp(-k * x))) * norm + 1) / 2;
  };
}
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

export class Animator {
  constructor() {
    this.v = new Map();
  }
  register(k, val = 0) {
    this.v.set(k, {
      value: val,
      from: val,
      to: val,
      t: 1,
      dur: 1,
      ease: sigmoidEase(),
      done: null,
    });
  }
  animate(k, to, dur = 1, ease = sigmoidEase()) {
    const s = this.v.get(k);
    Object.assign(s, { from: s.value, to, dur: Math.max(dur, 1e-6), t: 0, ease });
    return new Promise((r) => {
      s.done = r;
    });
  }
  get(k) {
    return this.v.get(k)?.value ?? 0;
  }
  update(dt) {
    for (const s of this.v.values()) {
      if (s.t >= 1) continue;
      s.t = Math.min(1, s.t + dt / s.dur);
      s.value = s.from + (s.to - s.from) * s.ease(s.t);
      if (s.t >= 1 && s.done) {
        s.done();
        s.done = null;
      }
    }
  }
}

/* ---------- full-screen triangle + offscreen shader pass ---------- */
export const FS_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const tri = new THREE.BufferGeometry();
tri.setAttribute(
  'position',
  new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
);
tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));

export function quadPass(fragmentShader, uniforms) {
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mesh = new THREE.Mesh(
    tri,
    new THREE.ShaderMaterial({
      vertexShader: FS_VERT,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    }),
  );
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { scene, cam, mesh, uniforms };
}

/** A pass that owns its own render target (noise fields, patterns, ping-pong). */
export class TargetPass {
  constructor(
    renderer,
    {
      width = 64,
      height = 64,
      fragmentShader,
      uniforms = {},
      wrap = THREE.RepeatWrapping,
      type = THREE.HalfFloatType,
    },
  ) {
    this.renderer = renderer;
    this.rt = new THREE.WebGLRenderTarget(width, height, {
      type,
      wrapS: wrap,
      wrapT: wrap,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    });
    this.uniforms = { uTime: { value: 0 }, uAspect: { value: 1 }, ...uniforms };
    this.pass = quadPass(fragmentShader, this.uniforms);
  }
  get texture() {
    return this.rt.texture;
  }
  setSize(w, h) {
    this.rt.setSize(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }
  render(t) {
    if (t !== undefined) this.uniforms.uTime.value = t;
    const prev = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(this.pass.scene, this.pass.cam);
    this.renderer.setRenderTarget(prev);
  }
  dispose() {
    this.rt.dispose();
    this.pass.mesh.material.dispose();
  }
}

/* ---------- shared GLSL ---------- */
export const GLSL_CONST = `
#define PI 3.14159265359
#define HPI 1.57079632679`;
export const GLSL_HASH = `
float hash21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`;
export const GLSL_ROT = `
mat2 rot2(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }`;
export const GLSL_HSV = `
vec3 hsv2rgb(vec3 h){ return ((clamp(abs(fract(h.x + vec3(0.,2.,1.)/3.)*6.-3.)-1.,0.,1.)-1.)*h.y+1.)*h.z; }
vec3 rgb2hsv(vec3 c){
  vec4 K = vec4(0., -1./3., 2./3., -1.);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  return vec3(abs(q.z + (q.w - q.y) / (6.*d + 1e-10)), d / (q.x + 1e-10), q.x);
}`;
// Ashima/Stefan Gustavson 3D simplex noise (MIT)
export const GLSL_SIMPLEX = `
vec3 m289(vec3 x){ return x - floor(x*(1./289.))*289.; }
vec4 m289(vec4 x){ return x - floor(x*(1./289.))*289.; }
vec4 perm(vec4 x){ return m289(((x*34.)+1.)*x); }
vec4 tInv(vec4 r){ return 1.79284291400159 - 0.85373472095314*r; }
float snoise(vec3 v){
  const vec2 C = vec2(1./6., 1./3.); const vec4 D = vec4(0., .5, 1., 2.);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1. - g;
  vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx; vec3 x2 = x0 - i2 + C.yyy; vec3 x3 = x0 - D.yyy;
  i = m289(i);
  vec4 p = perm(perm(perm(i.z + vec4(0., i1.z, i2.z, 1.)) + i.y + vec4(0., i1.y, i2.y, 1.)) + i.x + vec4(0., i1.x, i2.x, 1.));
  float n_ = .142857142857; vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49. * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7. * x_);
  vec4 x = x_ * ns.x + ns.yyyy; vec4 y = y_ * ns.x + ns.yyyy; vec4 h = 1. - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.+1.; vec4 s1 = floor(b1)*2.+1.; vec4 sh = -step(h, vec4(0.));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x); vec3 p1 = vec3(a0.zw, h.y); vec3 p2 = vec3(a1.xy, h.z); vec3 p3 = vec3(a1.zw, h.w);
  vec4 nrm = tInv(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= nrm.x; p1 *= nrm.y; p2 *= nrm.z; p3 *= nrm.w;
  vec4 m = max(.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.); m = m*m;
  return 42. * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}`;

export const smooth01 = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Width of the camera frustum at z = 0 (the wall / grid scale). */
export function frustumSpan(cam) {
  const h = 2 * Math.abs(cam.position.z) * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
  return Math.max(h, h * cam.aspect);
}
