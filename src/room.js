import * as THREE from 'three';

// A cylindrical wall made of shallow tiles. The gaps reveal the dark scene behind it.
export function createRoom() {
  const patternCanvas = document.createElement('canvas');
  patternCanvas.width = 1024;
  patternCanvas.height = 512;
  const context = patternCanvas.getContext('2d');
  context.fillStyle = '#000';
  context.fillRect(0, 0, 1024, 512);
  context.fillStyle = '#fff';
  context.font = '900 112px Arial';
  for (let row = 0; row < 5; row++) {
    for (let column = -1; column < 4; column++) {
      context.fillText('XERO', column * 330 + (row % 2) * 85, row * 110 + 90);
    }
  }
  const pattern = new THREE.CanvasTexture(patternCanvas);
  pattern.wrapS = pattern.wrapT = THREE.RepeatWrapping;
  const columns = 104;
  const rows = 76;
  const radius = 22;
  const span = 2.9;
  const tileAngle = span / columns;
  const tileHeight = 0.42;
  const uniforms = {
    uTime: { value: 0 },
    uScroll: { value: 0 },
    uScene: { value: 0 },
    uPointer: { value: Array.from({ length: 8 }, () => new THREE.Vector2(-2, -2)) },
    uCurrent: { value: null },
    uNext: { value: null },
    uPrevious: { value: null },
    uFollowing: { value: null },
    uWipe: { value: 0 },
    uSlide: { value: 0 },
    uPhase: { value: 0 },
    uDensity: { value: 1 },
    uPanelScale: { value: 1 },
    uPattern: { value: pattern },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec2 tileCoord;
      varying vec2 vTile;
      varying vec2 vWall;
      varying vec2 vScreen;
      varying float vFace;
      void main() {
        vTile = uv;
        vWall = tileCoord + (uv - .5) * vec2(${tileAngle.toFixed(8)}, ${tileHeight.toFixed(8)});
        vFace = max(0.0, normal.z);
        vec4 clip = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vScreen = clip.xy / clip.w * .5 + .5;
        gl_Position = clip;
      }`,
    fragmentShader: `
      uniform float uTime, uScroll, uScene, uWipe, uSlide, uDensity, uPanelScale, uPhase;
      uniform vec2 uPointer[8];
      uniform sampler2D uCurrent, uNext, uPrevious, uFollowing, uPattern;
      varying vec2 vTile, vWall, vScreen;
      varying float vFace;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec3 panel(vec2 p) {
        vec3 a = texture2D(uCurrent, clamp(p, 0., 1.)).rgb;
        vec3 b = texture2D(uNext, clamp(p, 0., 1.)).rgb;
        return mix(a, b, smoothstep(vScreen.x - .03, vScreen.x + .03, uWipe * 1.06 - .03));
      }
      void main() {
        float noise = hash(floor(vWall * vec2(280., 50.)));
        float band = .5 + .5 * sin(vWall.x * 18. + sin(vWall.y * 3. + uTime * .2));
        float grain = hash(gl_FragCoord.xy);
        float grid = smoothstep(.482, .5, abs(vTile.x - .5))
                   + smoothstep(.482, .5, abs(vTile.y - .5));
        if (uDensity > 1.5) {
          vec2 cell = fract(vTile * 2.);
          grid += .5 * (smoothstep(.46,.5,abs(cell.x-.5)) + smoothstep(.46,.5,abs(cell.y-.5)));
        }
        float letters = texture2D(uPattern, vec2(vWall.x * .65, vWall.y * .16 + uScroll * .015)).r;
        vec3 col = vec3(.0008, .0010, .0012) + vec3(.0007) * letters * band;
        col += vec3(.012, .016, .017) * grid;
        vec2 crossCell = abs(fract(vWall * vec2(5., .36) + .5) - .5);
        float crossMark = (1. - smoothstep(.003, .006, crossCell.x)) * (1. - smoothstep(.018, .024, crossCell.y))
                        + (1. - smoothstep(.018, .024, crossCell.x)) * (1. - smoothstep(.0015, .003, crossCell.y));
        col += vec3(.055, .065, .068) * crossMark;
        col += vec3(.0009) * noise + vec3(.0008) * grain;
        if (uScene < .5) {
          float blue = smoothstep(.55, 1.25, uPhase) * (1. - smoothstep(1.65, 2.3, uPhase));
          float green = smoothstep(1.6, 2.3, uPhase) * (1. - smoothstep(3., 3.7, uPhase));
          float wash = exp(-length((vScreen - vec2(.55, .53)) * vec2(2.2, 1.5)) * 2.);
          col += (vec3(.008, .018, .10) * blue + vec3(.004, .035, .022) * green)
                 * wash * (.3 + grid + .4 * band);
        }
        if (uScene > .5) {
          // The center image spans several tiles and the adjacent images wrap around the wall.
          float spacing = (uScene > 1.5 ? 1.0 : .75) * uPanelScale;
          float wallX = vWall.x + (uScene > 1.5 ? .14 * uPanelScale : uSlide * spacing);
          float panelIndex = floor((wallX + spacing * .5) / spacing);
          vec2 p = vec2((wallX - float(panelIndex) * spacing) / ((uScene > 1.5 ? .69 : .60) * uPanelScale) + .5, vWall.y / (7.3 * uPanelScale) + .5 + (uPanelScale < 1. ? .015 : 0.));
          float inside = step(0., p.x) * step(p.x, 1.) * step(0., p.y) * step(p.y, 1.);
          p = (p - .5) / 1.15 + .5;
          vec3 art = panel(p);
          if (panelIndex < -.5) art = texture2D(uPrevious, clamp(p, 0., 1.)).rgb;
          if (panelIndex > .5) {
            vec3 following = texture2D(uFollowing, clamp(p, 0., 1.)).rgb;
            vec3 next = texture2D(uNext, clamp(p, 0., 1.)).rgb;
            art = uScene < 1.5 ? (panelIndex > 1.5 ? following : next)
                               : mix(next, following, smoothstep(.35, .65, uWipe));
          }
          if (uScene < 1.5 && abs(panelIndex) < .5)
            art = texture2D(uCurrent, clamp(p, 0., 1.)).rgb;
          art = max(vec3(0.), (art - .18) * 1.14 + .18);
          art = clamp(mix(vec3(dot(art, vec3(.2126, .7152, .0722))), art, 1.18), 0., 1.);
          if (uScene > 1.5 && uPanelScale < 1.) art *= .20;
          col = mix(col, art * (.90 + .10 * noise), inside);
        }
        float wake = 0.;
        for (int i = 0; i < 8; i++) {
          vec2 d = vScreen - uPointer[i];
          d.x *= 1.6;
          wake += exp(-dot(d,d) * 110.) * (1. - float(i) / 9.);
        }
        col += vec3(.08, .29, .34) * min(wake, 1.) * (.3 + grid + (1. - vFace));
        col *= mix(.42, 1., vFace);
        col *= 1. - .46 * smoothstep(.25, .75, length(vScreen - .5));
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const geometry = new THREE.BoxGeometry(1, 1, .045);
  const coords = new Float32Array(columns * rows * 2);
  const mesh = new THREE.InstancedMesh(geometry, material, columns * rows);
  const transform = new THREE.Object3D();
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column;
      const angle = (column + .5) * tileAngle - span / 2;
      const y = (row - rows / 2 + .5) * tileHeight;
      transform.position.set(radius * Math.sin(angle), y, 12 - radius * Math.cos(angle));
      transform.rotation.y = -angle;
      transform.scale.set(radius * tileAngle * .996, tileHeight * .994, 1);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
      coords[index * 2] = angle;
      coords[index * 2 + 1] = y;
    }
  }
  geometry.setAttribute('tileCoord', new THREE.InstancedBufferAttribute(coords, 2));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  return { mesh, uniforms, dispose() { geometry.dispose(); material.dispose(); pattern.dispose(); mesh.dispose(); } };
}
