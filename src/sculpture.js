import * as THREE from 'three';
import { word, xmark } from './art.js';
import { createRoom } from './room.js';
import { fade, textureFrame } from './math.js';
import grainUrl from './assets/grain.webp';

function wordTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 270;
  const context = canvas.getContext('2d');
  context.scale(1.5, 1.5);
  context.fillStyle = '#fff';
  const svg = new DOMParser().parseFromString(word, 'image/svg+xml');
  for (const path of svg.querySelectorAll('path')) {
    context.fill(new Path2D(path.getAttribute('d')), path.getAttribute('fill-rule') || 'nonzero');
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createSculpture(width, height, onTextureLoad) {
  const mount = document.querySelector('#three');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: false, antialias: true, powerPreference: 'high-performance' });
  } catch {
    mount.classList.add('fallback');
    mount.innerHTML = xmark;
    document.dispatchEvent(new Event('stage-ready'));
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x07090a);
  mount.appendChild(renderer.domElement);
  const world = new THREE.Scene();
  const glassWorld = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, width / height, .1, 100);
  camera.position.z = 12;
  const room = createRoom();
  world.add(room.mesh);
  const logoTexture = wordTexture();
  const logoMaterial = new THREE.ShaderMaterial({
    uniforms: { uLogo: { value: logoTexture }, uTime: { value: 0 } },
    transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: `varying vec2 vUv; void main() {
      vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`,
    fragmentShader: `uniform sampler2D uLogo; uniform float uTime; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        float grain = hash(floor(vUv * vec2(680., 180.)) + floor(uTime * 8.));
        float wave = sin(vUv.y * 175. + sin(vUv.x * 60.));
        vec2 p = vUv + vec2((grain-.5)*.002 + wave*.0007, (grain-.5)*.0015);
        float alpha = texture2D(uLogo, p).a;
        gl_FragColor = vec4(vec3(.96), alpha);
        #include <colorspace_fragment>
      }`,
  });
  const logoGeometry = new THREE.PlaneGeometry(1, 1);
  const logo = new THREE.Mesh(logoGeometry, logoMaterial);
  world.add(logo);
  const shape = new THREE.Shape();
  const xy = (x, y) => [(x-.5)*6, (y-.5)*5.2];
  const line = (x, y) => shape.lineTo(...xy(x, y));
  const curve = (cx, cy, x, y) => shape.quadraticCurveTo(...xy(cx, cy), ...xy(x, y));
  shape.moveTo(...xy(0, 0)); line(.30, 0);
  curve(.40, .14, .5, .25); curve(.60, .14, .70, 0); line(1, 0);
  curve(.97, .22, 1, .36); curve(.96, .43, .87, .5);
  curve(.96, .57, 1, .64); curve(.97, .80, 1, 1); line(.70, 1);
  curve(.60, .86, .5, .75); curve(.40, .86, .30, 1); line(0, 1);
  curve(.03, .80, 0, .64); curve(.04, .57, .13, .5);
  curve(.04, .43, 0, .36); curve(.03, .22, 0, 0);
  shape.closePath();
  const glassGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: .72, bevelEnabled: true, bevelSize: .065, bevelThickness: .065, bevelSegments: 4, steps: 1,
  });
  glassGeometry.translate(0, 0, -.36);
  const target = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const loadingManager = new THREE.LoadingManager();
  loadingManager.onLoad = () => document.dispatchEvent(new Event('stage-ready'));
  const loader = new THREE.TextureLoader(loadingManager);
  const grain = loader.load(grainUrl, onTextureLoad);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  const glassUniforms = {
    uScene: { value: target.texture }, uGrain: { value: grain },
    uResolution: { value: new THREE.Vector2() }, uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2(-2, -2) },
    uMobile: { value: 0 },
    uPhase: { value: 0 },
    uBehindPanel: { value: 0 }, uAspect: { value: width / height },
  };
  const glassMaterial = new THREE.ShaderMaterial({
    uniforms: glassUniforms,
    vertexShader: `
      varying vec3 vNormal, vView;
      varying vec2 vUv;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        vUv = position.xy * .15 + .5;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D uScene, uGrain;
      uniform vec2 uResolution, uPointer;
      uniform float uTime, uMobile, uBehindPanel, uAspect, uPhase;
      varying vec3 vNormal, vView;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise2(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                   mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      void main() {
        vec2 uv = gl_FragCoord.xy / uResolution;
        if (uBehindPanel > .5) {
          float halfHeight = uMobile > .5 ? min(.26, uAspect * .28) : .26;
          float halfWidth = uMobile > .5 ? .49 : .28;
          if (abs(uv.x - .5) < halfWidth && abs(uv.y - .5) < halfHeight) discard;
        }
        vec3 n = normalize(vNormal);
        float grain = texture2D(uGrain, vUv * vec2(2.1, 3.2)).r;
        float fine = texture2D(uGrain, vUv * vec2(8., 13.)).g;
        float wave = noise2(vUv * vec2(7., 15.) + vec2(uTime * .025, 0.));
        float ripple = noise2(vUv * vec2(75., 240.));
        float scratch = noise2(vUv * vec2(26., 650.));
        n.xy += (vUv - .5) * .62 + vec2(grain - .5, fine - .5) * .15;
        n.xy += vec2(wave - .5, ripple - .5) * .18;
        n = normalize(n);
        float fresnel = pow(1. - abs(dot(n, normalize(vView))), 3.);
        vec2 bend = n.xy * .14 + vec2(wave - .5, ripple - .5) * .007;
        bend += vec2(scratch - .5, fine - .5) * .002;
        bend *= mix(1., .38, uMobile);
        vec3 col = vec3(
          texture2D(uScene, clamp(uv + bend * 1.012, .001, .999)).r,
          texture2D(uScene, clamp(uv + bend, .001, .999)).g,
          texture2D(uScene, clamp(uv + bend * .988, .001, .999)).b);
        float shine = pow(max(dot(n, normalize(vec3(-.35, .7, .8))), 0.), 28.);
        float reflection = pow(max(0., 1. - abs(n.x + n.y * .6 + .12)), 20.);
        float pointer = exp(-length((uv-uPointer)*vec2(1.6,1.))*8.);
        col = col * (1.03 + grain * .12) + vec3(.003,.005,.006) * grain;
        vec3 shadeN = normalize(n + vec3((vUv - .5) * .9, 0.));
        vec3 ray = reflect(-normalize(vView), shadeN);
        float strip = 1. - smoothstep(.025, .16, abs(ray.y + ray.x * .45 - .18));
        float pane = .35 + .65 * smoothstep(.08, .2, abs(fract(ray.x * 7.) - .5));
        float sheen = strip * pane * (.25 + .75 * ripple);
        col += vec3(.35,.47,.5) * (shine * .35 + reflection * .035 + sheen * .42) * grain;
        col += vec3(.018,.028,.031) * (smoothstep(.88, 1., cos(ray.x * 65.)) + smoothstep(.9, 1., cos(ray.y * 58.))) * (.25 + grain) * (1. - smoothstep(.3,.8,col.r));
        float edge = 1. - smoothstep(.65, .98, abs(normalize(vNormal).z));
        vec3 spectrum = .5 + .5 * cos(vec3(0., 2.1, 4.2) + ray.x * 18. + ray.y * 12.);
        col += edge * spectrum * (.04 + .14 * fresnel);
        float diagonal = uv.y + uv.x * .55 + (wave - .5) * .035;
        float band = exp(-pow(abs(diagonal - .78) / .065, 2.))
                   + .75 * exp(-pow(abs(diagonal - .43) / .045, 2.));
        float lattice = .55 + .45 * smoothstep(.1, .45, abs(sin(vUv.x * 360.) * sin(vUv.y * 360.)));
        col += vec3(.65, .72, .75) * band * lattice * (.3 + .7 * ripple) * mix(.10, .85, uMobile);
        col *= mix(.81 + .19 * scratch, 1., smoothstep(.3, .8, max(col.r, max(col.g, col.b))));
        float cyan = exp(-length((uv - vec2(.67, .23)) * vec2(1.5, 1.)) * 4.);
        col += vec3(.008,.085,.10) * cyan * (.3 + grain);
        col += vec3(.015,.20,.24) * pointer * (.3 + grain);
        // Broad reflected light moves across the glass as the X turns.
        float blueLight = smoothstep(.55, 1.25, uPhase) * (1. - smoothstep(1.65, 2.3, uPhase));
        float greenLight = smoothstep(1.6, 2.3, uPhase) * (1. - smoothstep(3., 3.7, uPhase));
        float lightBand = exp(-pow(abs(ray.y + ray.x * .24 - .12) / .34, 2.));
        float panes = .45 + .55 * smoothstep(.05, .24, abs(fract(ray.x * 5.) - .5));
        col += (vec3(.015, .055, .65) * blueLight + vec3(.015, .28, .18) * greenLight)
             * lightBand * panes * (.55 + .45 * ripple) * (1. - uBehindPanel);
        col += fresnel * vec3(.24,.34,.4);
        float neutral = 1. - smoothstep(.45, 1.15, uPhase)
                        + smoothstep(3.15, 3.7, uPhase);
        col = mix(col, vec3(dot(col, vec3(.2126,.7152,.0722))), clamp(neutral * .9, 0., .9));
        if (uBehindPanel > .5) col = mix(col, vec3(dot(col, vec3(.2126,.7152,.0722))), .85);
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const glass = new THREE.Mesh(glassGeometry, glassMaterial);
  glassWorld.add(glass);
  const images = [
    'cognexa','tiny-homes-sa','otaku-kulture','cajee-botes','vital-socks',
    'austek-engineering','peak-leads','service-web','service-search','cognexa-reel',
  ].map((name) => {
    const texture = loader.load(import.meta.env.BASE_URL + 'images/' + name + '.webp', onTextureLoad);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    return texture;
  });
  const pointer = new THREE.Vector2(-2, -2);
  const trail = room.uniforms.uPointer.value;
  const onPointer = (event) => pointer.set(event.clientX / innerWidth, 1 - event.clientY / innerHeight);
  const onLeave = () => pointer.set(-2, -2);
  window.addEventListener('pointermove', onPointer, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  let state = { section: 0, progress: 0, project: 0 };
  function resize(w, h) {
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    room.uniforms.uDensity.value = w <= 850 ? 2 : 1;
    room.uniforms.uPanelScale.value = w <= 850 ? Math.min(1, Math.max(.28, (w / h) / .912)) : 1;
    glassUniforms.uAspect.value = w / h;
    target.setSize(size.x, size.y);
    glassUniforms.uResolution.value.copy(size);
    const visibleHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 13;
    const visibleWidth = visibleHeight * camera.aspect;
    const wide = w > 850 ? fade(w / h, 1.65, 1.78) : 0;
    const logoWidth = visibleWidth * (w <= 850 ? .9 : 1.3 * (1 - .5 * wide));
    logo.scale.set(logoWidth, logoWidth * 180 / 800, 1);
    logo.position.set(0, visibleHeight * (w <= 850 ? .04 : .09), -1);
  }
  resize(width, height);
  mount.classList.add('ready');
  return {
    resize,
    setState(next) { state = next; },
    render(time, motion, w, h, reducedMotion) {
      const { section, progress, project } = state;
      const compact = w <= 850;
      camera.position.set(Math.sin(motion * .65) * .75 * (compact ? .15 : 1), Math.sin(motion * .45) * .22 * (compact ? .3 : 1),
        12 - (1 - Math.cos(motion * .8)) * .22);
      camera.lookAt(0, 0, -5);
      const hero = section === 0 && progress < .4;
      const behindPanel = section === 1;
      logo.visible = hero;
      glass.visible = section === 0 || behindPanel;
      const u = room.uniforms;
      u.uTime.value = reducedMotion ? 0 : time * .001;
      logoMaterial.uniforms.uTime.value = u.uTime.value;
      u.uScroll.value = motion;
      u.uPhase.value = reducedMotion ? 0 : motion;
      u.uScene.value = section === 5 ? 2 : section === 1 ? 1 : 0;
      const frame = textureFrame(section, progress, project);
      u.uCurrent.value = images[frame.index];
      u.uNext.value = images[frame.next];
      u.uPrevious.value = images[frame.previous];
      u.uFollowing.value = images[frame.following];
      u.uWipe.value = fade(frame.fraction, .15, .65);
      u.uSlide.value = section === 1 ? frame.fraction : 0;
      if (!reducedMotion) {
        for (let i = trail.length - 1; i > 0; i--) trail[i].lerp(trail[i-1], .32);
        trail[0].lerp(pointer, .38);
      } else trail.forEach((p) => p.set(-2,-2));
      glassUniforms.uPointer.value.copy(trail[0]);
      glassUniforms.uTime.value = u.uTime.value;
      const mobile = w <= 850;
      const wide = !mobile ? fade(w / h, 1.65, 1.78) : 0;
      glassUniforms.uMobile.value = mobile ? 1 : 0;
      glassUniforms.uPhase.value = reducedMotion ? 0 : motion;
      glassUniforms.uBehindPanel.value = behindPanel ? 1 : 0;
      glass.scale.setScalar(behindPanel ? .85 * room.uniforms.uPanelScale.value : mobile ? Math.min(1.25, .95 + w / h * .25) : 1.89 * (1 - .48 * wide));
      if (mobile && !behindPanel) glass.scale.x *= 1.4;
      glass.position.set(0, mobile ? -.25 : -.18, 0);
      // The X turns edge-on as the demand copy crosses the viewport, then
      // settles behind the work panels. Motion follows the smoothed scroll.
      const turn = behindPanel ? .34 + Math.sin(motion * .8) * .12
        : fade(motion, 1.15, 2.45) * 1.12 * (1 - fade(motion, 3.15, 3.7) * .7);
      glass.rotation.set(
        reducedMotion ? 0 : .035 * Math.sin(time * .0007) + turn * .09,
        reducedMotion ? 0 : turn,
        reducedMotion ? 0 : -.025 * turn,
      );
      if (glass.visible) {
        renderer.setRenderTarget(target);
        renderer.render(world, camera);
        renderer.setRenderTarget(null);
      }
      renderer.render(world, camera);
      if (glass.visible) {
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.render(glassWorld, camera);
        renderer.autoClear = true;
      }
    },
    dispose() {
      window.removeEventListener('pointermove', onPointer);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      room.dispose(); glassGeometry.dispose(); glassMaterial.dispose(); target.dispose();
      logoGeometry.dispose(); logoMaterial.dispose(); logoTexture.dispose(); grain.dispose();
      images.forEach((image) => image.dispose());
      renderer.dispose(); renderer.domElement.remove(); mount.classList.remove('ready');
    },
  };
}
