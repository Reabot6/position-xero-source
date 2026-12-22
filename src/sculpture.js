import * as THREE from 'three';
import { xmark } from './art.js';
import grainUrl from './assets/grain.webp';
import plateUrl from './assets/plate.webp';

export function createSculpture(W, H, onTextureLoad) {
  const mount = document.querySelector('#three');
  let renderer, world, camera, sculpture;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(W, H);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);
    world = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);
    camera.position.z = 12;
    const env = document.createElement('canvas');
    env.width = 1024;
    env.height = 512;
    const e = env.getContext('2d');
    const bg = e.createLinearGradient(0, 0, 0, 512);
    [
      [0, '#202b36'],
      [0.24, '#626f76'],
      [0.38, '#080c12'],
      [0.48, '#899194'],
      [0.52, '#171c20'],
      [0.7, '#131c24'],
      [1, '#353b44'],
    ].forEach(([p, c]) => bg.addColorStop(p, c));
    e.fillStyle = bg;
    e.fillRect(0, 0, 1024, 512);
    let seed = 73;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 180; i++) {
      const x = rand() * 1024,
        y = rand() * 512;
      e.fillStyle = `rgba(220,234,239,${rand() * 0.22})`;
      e.fillRect(x, y, rand() * 130 + 2, rand() * 6 + 1);
    }
    for (const [x, y, w, h] of [
      [60, 80, 160, 80],
      [360, 115, 210, 36],
      [690, 65, 135, 155],
      [870, 270, 135, 28],
    ]) {
      e.fillStyle = '#dce4e6';
      e.fillRect(x, y, w, h);
      e.fillStyle = '#647077';
      for (let j = x + 12; j < x + w; j += 16) e.fillRect(j, y, 2, h);
    }
    const envTex = new THREE.CanvasTexture(env);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    world.environment = pmrem.fromEquirectangular(envTex).texture;
    envTex.dispose();
    pmrem.dispose();
    const loader = new THREE.TextureLoader();
    const bump = loader.load(grainUrl, onTextureLoad);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    const shape = new THREE.Shape();
    const pts = [
      [0, 0],
      [0.34, 0],
      [0.5, 0.16],
      [0.66, 0],
      [1, 0],
      [1, 0.34],
      [0.84, 0.5],
      [1, 0.66],
      [1, 1],
      [0.66, 1],
      [0.5, 0.84],
      [0.34, 1],
      [0, 1],
      [0, 0.66],
      [0.16, 0.5],
      [0, 0.34],
    ];
    pts.forEach(([x, y], i) => shape[i ? 'lineTo' : 'moveTo']((x - 0.5) * 6, (y - 0.5) * 5.2));
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.82,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.055,
      bevelSegments: 3,
      steps: 1,
    });
    geometry.translate(0, 0, -0.41);
    // The original textures are baked offline to avoid a large pixel loop on startup.
    const plateTex = loader.load(plateUrl, onTextureLoad);
    plateTex.colorSpace = THREE.SRGBColorSpace;
    const pos = geometry.attributes.position,
      uv = geometry.attributes.uv;
    for (let i = 0; i < pos.count; i++)
      uv.setXY(i, (pos.getX(i) + 3) / 6, (pos.getY(i) + 2.6) / 5.2);
    uv.needsUpdate = true;
    const face = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: plateTex,
      metalness: 0.8,
      roughness: 0.31,
      bumpMap: bump,
      bumpScale: 0.045,
      envMapIntensity: 1.25,
      emissive: 0xffffff,
      emissiveMap: plateTex,
      emissiveIntensity: 0.24,
      clearcoat: 0.3,
      clearcoatRoughness: 0.25,
    });
    const edge = new THREE.MeshStandardMaterial({
      color: 0x77858d,
      metalness: 0.95,
      roughness: 0.24,
      bumpMap: bump,
      bumpScale: 0.025,
    });
    sculpture = new THREE.Mesh(geometry, [face, edge]);
    const rim = new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry, 35),
      new THREE.LineBasicMaterial({
        color: 0x91a9b5,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    );
    sculpture.add(rim);
    world.add(sculpture);
    const light = new THREE.DirectionalLight(0xffffff, 2.6);
    light.position.set(2, 5, 6);
    world.add(light);
    const cyan = new THREE.PointLight(0x24dfff, 5, 18);
    cyan.position.set(3, -2, 4);
    world.add(cyan);
    const warm = new THREE.PointLight(0xff7025, 3, 15);
    warm.position.set(-4, 2, 3);
    world.add(warm);
  } catch {
    renderer?.dispose();
    mount.classList.add('fallback');
    mount.innerHTML = xmark;
    return null;
  }

  return {
    resize(width, height) {
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    render(time, motion, width, height, reducedMotion) {
      const mobile = width < 700;
      world.environmentRotation.y = motion * 0.28;
      sculpture.rotation.set(
        reducedMotion ? motion * 0.13 : 0.025 * Math.sin(time * 0.0007) + motion * 0.13,
        Math.sin(motion * 1.35) * 0.8 + motion * 0.26,
        Math.sin(motion * 0.8) * 0.045,
      );
      sculpture.scale.setScalar(mobile ? Math.min(0.85, (width / height) * 1.23) : 1.05);
      sculpture.position.set(0, mobile ? 0.05 : -0.16, 0);
      renderer.render(world, camera);
    },
  };
}
