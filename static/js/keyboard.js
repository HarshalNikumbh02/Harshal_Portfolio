// The hero: SOFTWARE DEVELOPER as a mechanical keyboard you can really type on.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { C, addView, calm, corners, fitCamera, leanToPointer, makeScene, mat, box, mesh, spring, textPlane } from './stage.js';

const UNIT = 1;
const TOP = 0.62;

const WIDE = [
  [...'SOFTWARE'].map((ch) => ({ ch, color: 'blue' })),
  [...'DEVELOPER'].map((ch) => ({ ch, color: 'white' })),
  [{ label: 'Harshal Nikumbh', key: ' ', w: 6.5, color: 'ink' }, { label: 'Enter', key: 'Enter', w: 2.5, color: 'coral' }],
];
const TALL = [
  [...'SOFT'].map((ch) => ({ ch, color: 'blue', w: 1.25 })),
  [...'WARE'].map((ch) => ({ ch, color: 'blue', w: 1.25 })),
  [...'DEVEL'].map((ch) => ({ ch, color: 'white' })),
  [...'OPER'].map((ch) => ({ ch, color: 'white', w: 1.25 })),
  [{ label: 'Harshal Nikumbh', key: ' ', w: 3.4, color: 'ink' }, { label: 'Enter', key: 'Enter', w: 1.6, color: 'coral' }],
];
const PAINT = {
  blue: [C.blue, '#ffffff'], white: [0xf7f9ff, '#1f4fd8'], ink: [C.ink, '#ffcb1f'], coral: [C.coral, '#ffffff'],
};

export function capGeometry(w, d) {
  const h = TOP;
  const g = new RoundedBoxGeometry(w, h, d, 6, 0.1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const up = (p.getY(i) + h / 2) / h; // 0 at the skirt, 1 at the top
    const inset = 0.13 * up;
    p.setX(i, p.getX(i) * (1 - inset / (w / 2)));
    p.setZ(i, p.getZ(i) * (1 - inset / (d / 2)) - 0.03 * up);
  }
  g.computeVertexNormals();
  g.translate(0, h / 2, 0);
  return g;
}

export function keyboard(canvas, { onEnter, onPress }) {
  const scene = makeScene({ shadow: 7, sun: [-5, 10, 3.5], light: 1.6 });
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 120);
  const board = new THREE.Group();
  scene.add(board);
  const lean = leanToPointer(canvas, board, 0.09);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ color: 0x7a4b00, opacity: 0.32 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.42;
  floor.receiveShadow = true;
  scene.add(floor);

  const materials = {};
  for (const [name, [color]] of Object.entries(PAINT)) materials[name] = mat(color, { roughness: 0.42 });
  const caseMaterial = mat(0xf7f9ff, { roughness: 0.35 });
  const plateMaterial = mat(C.ink, { roughness: 0.7 });

  let keys = [];
  let tall = null;

  function build(rows) {
    board.clear();
    keys = [];
    const width = Math.max(...rows.map((r) => r.reduce((s, k) => s + (k.w || 1), 0)));
    const depth = rows.length;
    const shell = box(width + 0.5, 0.5, depth + 0.5, caseMaterial, 0.2);
    shell.position.y = -0.17;
    const plate = box(width + 0.12, 0.1, depth + 0.12, plateMaterial, 0.05);
    plate.position.y = 0.05;
    board.add(shell, plate);

    rows.forEach((row, r) => {
      const rowWidth = row.reduce((s, k) => s + (k.w || 1), 0);
      const stretch = width / rowWidth;
      let x = -width / 2;
      row.forEach((spec, i) => {
        const w = (spec.w || 1) * stretch * UNIT;
        const cap = new THREE.Group();
        const body = mesh(capGeometry(w - 0.07, 0.93), materials[spec.color]);
        const legend = textPlane(spec.ch || spec.label, w - 0.34, 0.68, {
          color: PAINT[spec.color][1], size: spec.ch ? 0.98 : 0.52, weight: 900,
        });
        legend.position.set(0, TOP + 0.004, -0.03);
        cap.add(body, legend);
        cap.position.set(x + w / 2, 0.16, r - (depth - 1) / 2);
        x += w;
        board.add(cap);
        const key = {
          cap, code: spec.key || spec.ch, held: false, release: 0,
          s: { x: calm ? 0 : 5 + r * 1.2 + i * 0.35, v: 0, to: 0 },
          delay: calm ? 0 : 0.1 + (r * 4 + i) * 0.035,
        };
        body.userData.key = key;
        keys.push(key);
      });
    });
    board.userData.points = corners(width / 2 + 0.25, 0.75, depth / 2 + 0.25, -0.4);
  }

  function layout(aspect) {
    const next = aspect < 1.05;
    if (next !== tall) {
      tall = next;
      build(tall ? TALL : WIDE);
    }
    fitCamera(camera, board.userData.points, tall ? [0.05, 1, 0.36] : [0.07, 1, 0.5], [0, 0, tall ? 0.05 : 0.1], 0.92);
  }

  function press(key) {
    if (!key || key.held) return;
    key.held = true;
    key.delay = 0;
    key.s.to = -0.3;
    onPress?.();
  }
  function release(key) {
    if (!key?.held) return;
    key.held = false;
    key.s.to = 0;
    if (key.code === 'Enter') onEnter?.();
  }

  const typing = (e) => e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, button, a, summary, [role="dialog"]');
  const match = (e) => keys.filter((k) => k.code === (e.key.length === 1 ? e.key.toUpperCase() : e.key));
  const onScreen = () => canvas.getBoundingClientRect().bottom > 80;
  addEventListener('keydown', (e) => {
    if (typing(e) || !onScreen()) return;
    const hit = match(e);
    if (hit.length && (e.key === ' ' || e.key === 'Enter')) e.preventDefault();
    if (!e.repeat) hit.forEach(press);
  });
  addEventListener('keyup', (e) => match(e).forEach(release));
  addEventListener('blur', () => keys.forEach((k) => { k.held = false; k.s.to = 0; }));

  const ray = new THREE.Raycaster();
  const point = new THREE.Vector2();
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    point.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(point, camera);
    return ray.intersectObjects(board.children, true).find((h) => h.object.userData.key)?.object.userData.key;
  }
  let touched = null;
  canvas.addEventListener('pointerdown', (e) => { touched = pick(e); press(touched); });
  addEventListener('pointerup', () => { release(touched); touched = null; });
  addEventListener('pointercancel', () => {
    if (touched) { touched.held = false; touched.s.to = 0; touched = null; }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') canvas.style.cursor = pick(e) ? 'pointer' : '';
  });

  addView({
    canvas, scene, camera, layout,
    update(dt) {
      lean(dt);
      for (const key of keys) {
        if (key.delay > 0) key.delay -= dt;
        else spring(key.s, dt, key.held ? 900 : 190, key.held ? 46 : 17);
        key.cap.position.y = 0.16 + Math.max(key.s.x, -0.34);
      }
    },
  });
}
