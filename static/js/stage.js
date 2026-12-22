// One WebGL renderer shared by every 3D model on the page. Each model is drawn
// off screen, then copied to its own <canvas>. Models out of view cost nothing.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const C = {
  yellow: 0xffcb1f, blue: 0x1f4fd8, ink: 0x0f1b3d, ice: 0xe6edfb,
  white: 0xffffff, coral: 0xff4b3a, sky: 0x7fb2ff,
};
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer = null;
let environment = null;
const views = new Set();
let running = false;
let last = 0;

export function start3D() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return false;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping; // keeps the brand colours exact
  renderer.setScissorTest(true);
  const pmrem = new THREE.PMREMGenerator(renderer);
  environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  document.addEventListener('visibilitychange', wake);
  return true;
}

export function makeScene({ shadow = 6, sun = [-4, 9, 5], light = 1.5 } = {}) {
  const scene = new THREE.Scene();
  scene.environment = environment;
  scene.environmentIntensity = 0.5;
  const key = new THREE.DirectionalLight(0xffffff, light);
  key.position.set(...sun);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 0.5, far: 40 });
  scene.add(key);
  return scene;
}

// view: { canvas, scene, camera, update(dt, time), layout(aspect), always }
export function addView(view) {
  view.visible = false;
  view.ctx = view.canvas.getContext('2d');
  if (view.always) {
    view.visible = true; // For something that moves itself on and off screen
    wake();
  } else {
    new IntersectionObserver(([entry]) => {
      view.visible = entry.isIntersecting;
      wake();
    }, { rootMargin: '80px' }).observe(view.canvas);
  }
  new ResizeObserver(() => resize(view)).observe(view.canvas);
  views.add(view);
  resize(view);
  wake();
}

function resize(view) {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(view.canvas.clientWidth * ratio));
  const h = Math.max(1, Math.round(view.canvas.clientHeight * ratio));
  if (view.w === w && view.h === h) return;
  view.w = view.canvas.width = w;
  view.h = view.canvas.height = h;
  view.camera.aspect = w / h;
  view.camera.updateProjectionMatrix();
  view.layout?.(w / h);
  if (view.visible) draw(view);
}

function draw(view) {
  const size = renderer.getSize(new THREE.Vector2());
  // The buffer only ever grows, so models of different sizes don't reallocate it.
  if (size.x < view.w || size.y < view.h) {
    renderer.setSize(Math.max(size.x, view.w), Math.max(size.y, view.h), false);
  }
  renderer.setViewport(0, 0, view.w, view.h);
  renderer.setScissor(0, 0, view.w, view.h);
  renderer.render(view.scene, view.camera);
  const top = renderer.domElement.height - view.h;
  view.ctx.clearRect(0, 0, view.w, view.h);
  view.ctx.drawImage(renderer.domElement, 0, top, view.w, view.h, 0, 0, view.w, view.h);
}

function wake() {
  if (running || document.hidden) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(tick);
}

function tick(now) {
  const active = [...views].filter((v) => v.visible);
  if (!active.length || document.hidden) {
    running = false;
    return;
  }
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  for (const view of active) {
    // A model can return false to say that nothing changed.
    if (view.update(dt, now / 1000) !== false) draw(view);
  }
  requestAnimationFrame(tick);
}

// Centre the points in the canvas and move in until they fill it.
export function fitCamera(camera, points, dir, target, margin = 0.94, turned = 0) {
  const d = new THREE.Vector3(...dir).normalize();
  const t = new THREE.Vector3(...target);
  const up = new THREE.Vector3(0, 1, 0);
  const p = new THREE.Vector3();
  const right = new THREE.Vector3();
  const above = new THREE.Vector3();
  let distance = 30;
  for (let i = 0; i < 12; i++) {
    camera.position.copy(t).addScaledVector(d, distance);
    camera.lookAt(t);
    camera.updateMatrixWorld();
    let [l, r, low, high] = [9, -9, 9, -9];
    for (const q of points) {
      p.set(...q).applyAxisAngle(up, turned).project(camera);
      l = Math.min(l, p.x); r = Math.max(r, p.x);
      low = Math.min(low, p.y); high = Math.max(high, p.y);
    }
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * distance;
    camera.matrixWorld.extractBasis(right, above, p);
    t.addScaledVector(right, ((l + r) / 2) * half * camera.aspect);
    t.addScaledVector(above, ((low + high) / 2) * half);
    distance *= Math.max((r - l) / 2, (high - low) / 2) / margin;
  }
  camera.position.copy(t).addScaledVector(d, distance);
  camera.lookAt(t);
}

export function corners(x, y, z, y0 = 0) {
  const out = [];
  for (const a of [-x, x]) for (const b of [y0, y]) for (const c of [-z, z]) out.push([a, b, c]);
  return out;
}

export const mat = (color, options = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, ...options });

export function box(w, h, d, material, radius = 0.06) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function mesh(geometry, material) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function textPlane(text, w, h, { color = '#0f1b3d', size = 0.6, weight = 800, align = 'center' } = {}) {
  const canvas = document.createElement('canvas');
  const scale = 256 / Math.min(w, h, 1);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const g = canvas.getContext('2d');
  let px = canvas.height * size;
  const font = () => `${weight} ${px}px "M PLUS Rounded 1c", sans-serif`;
  g.font = font();
  const wide = g.measureText(text).width;
  if (wide > canvas.width * 0.94) px *= (canvas.width * 0.94) / wide;
  g.font = font();
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  const m = g.measureText(text);
  const y = canvas.height / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  g.fillText(text, align === 'center' ? canvas.width / 2 : canvas.width * 0.03, y);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.receiveShadow = true;
  return plane;
}

// A small spring: s = { x, v, to }
export function spring(s, dt, stiffness = 260, damping = 20) {
  const steps = Math.max(1, Math.ceil(dt / 0.008));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    s.v += ((s.to - s.x) * stiffness - s.v * damping) * h;
    s.x += s.v * h;
  }
  return s.x;
}

export const ease = (a, b, dt, rate = 6) => a + (b - a) * (1 - Math.exp(-rate * dt));

// The model turns slightly towards the pointer.
export function leanToPointer(element, group, amount = 0.12, base = 0) {
  const goal = { x: 0, y: 0 };
  if (!calm) {
    element.addEventListener('pointermove', (e) => {
      const r = element.getBoundingClientRect();
      goal.y = ((e.clientX - r.left) / r.width - 0.5) * 2 * amount;
      goal.x = ((e.clientY - r.top) / r.height - 0.5) * 2 * amount * 0.5;
    });
    element.addEventListener('pointerleave', () => { goal.x = goal.y = 0; });
  }
  group.rotation.y = base;
  return (dt) => {
    group.rotation.x = ease(group.rotation.x, goal.x, dt, 5);
    group.rotation.y = ease(group.rotation.y, base + goal.y, dt, 5);
  };
}

export const wait = (ms) => new Promise((done) => setTimeout(done, calm ? Math.min(ms, 250) : ms));
