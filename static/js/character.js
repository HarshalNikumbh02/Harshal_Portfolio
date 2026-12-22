// Cartoon Harshal. He rides a keycap, follows the cursor and comments on whatever it stops on.
// His lines live in the database: edit them in the admin under "Character lines".
import * as THREE from 'three';
import { capGeometry } from './keyboard.js';
import { C, addView, calm, corners, ease, fitCamera, makeScene, mat, mesh, spring } from './stage.js';

const SKIN = 0xcf8c60;
const HAIR = '#1d1614';
const { clamp, smoothstep, lerp } = THREE.MathUtils;

/* ---------- Building him ---------- */

// A point on the head. az: angle around (0 is the front). el: angle up. off: distance above the skin.
function headPoint(az, el, off, out) {
  out.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const down = Math.max(0, -out.y);
  const x = out.x * (0.5 - 0.06 * down * down);
  const y = out.y * 0.56;
  const z = out.z * (0.48 - 0.03 * down);
  return out.set(x + out.x * off, y + out.y * off, z + out.z * off);
}

// Hair and beard are copies of the head that rise above the skin inside their
// outline and sink below it outside, so the edges come out smooth.
function headShell(offset, { az = Math.PI, low = -Math.PI / 2, high = Math.PI / 2, nx = 150, ny = 110, color } = {}) {
  const position = [];
  const uv = [];
  const colors = [];
  const index = [];
  const p = new THREE.Vector3();
  const c = new THREE.Color();
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const a = lerp(-az, az, i / nx);
    const e = lerp(low, high, j / ny);
    const y = Math.sin(e) * 0.56;
    headPoint(a, e, offset(a, y), p);
    position.push(p.x, p.y, p.z);
    uv.push(i / nx, j / ny);
    if (color) { color(a, y, c); colors.push(c.r, c.g, c.b); }
    if (i < nx && j < ny) {
      const k = j * (nx + 1) + i;
      index.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// Smooth curve through [angle, height] points.
function curve(points, a) {
  const x = Math.abs(a);
  for (let i = 1; i < points.length; i++) {
    if (x <= points[i][0]) return lerp(points[i - 1][1], points[i][1], smoothstep(x, points[i - 1][0], points[i][0]));
  }
  return points.at(-1)[1];
}
const HAIRLINE = [[0, 0.3], [0.55, 0.31], [0.95, 0.25], [1.12, 0.1], [1.35, 0.03], [1.6, 0.05], [1.9, -0.2], [3.2, -0.3]];
const BEARDLINE = [[0, -0.125], [0.3, -0.14], [0.62, -0.29], [0.85, -0.27], [1.08, -0.13], [1.22, 0.09], [1.48, 0.09], [1.62, -0.36], [3.2, -0.6]];

function hairOffset(a, y) {
  const inside = y - curve(HAIRLINE, a);
  const top = smoothstep(y, 0.2, 0.4);
  const front = Math.exp(-((a - 0.15) ** 2) / 0.9);
  const strands = 0.02 * Math.sin(a * 7 + y * 16) + 0.011 * Math.sin(a * 17 - y * 24);
  const volume = 0.022 + top * (0.1 + 0.11 * front + strands);
  return clamp(inside * 1.6, -0.04, volume);
}
const beardOffset = (a, y) => clamp((curve(BEARDLINE, a) - y) * 0.9, -0.04, 0.034 + 0.03 * smoothstep(-y, 0.3, 0.55));

const FACE = { w: 1024, h: 768, az: 1, low: -0.8, high: 0.7 };
const FX = (a) => ((a + FACE.az) / (2 * FACE.az)) * FACE.w;
const FY = (e) => ((FACE.high - e) / (FACE.high - FACE.low)) * FACE.h;

// Eyes, eyebrows and mouth are drawn flat, then wrapped around the face.
function drawFace(g, { blink, lookX, lookY, talk, happy }) {
  g.clearRect(0, 0, FACE.w, FACE.h);
  g.lineCap = g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const x = FX(s * 0.38);
    const y = FY(0.06);
    g.save();
    g.translate(x, y);
    g.scale(1.38, 1.38);
    g.translate(-x, -y);
    g.strokeStyle = HAIR;
    if (blink || happy) {
      g.lineWidth = 17;
      g.beginPath();
      if (happy) g.arc(x, y + 24, 56, Math.PI * 1.16, Math.PI * 1.84);
      else { g.moveTo(x - 54, y + 8); g.quadraticCurveTo(x, y + 24, x + 54, y + 8); }
      g.stroke();
    } else {
      g.save();
      g.beginPath();
      g.ellipse(x, y, 62, 56, 0, 0, 7);
      g.fillStyle = '#fff';
      g.fill();
      g.clip();
      const px = x + lookX * 24;
      const py = y + lookY * 18;
      g.fillStyle = '#4a2818';
      g.beginPath(); g.arc(px, py, 39, 0, 7); g.fill();
      g.fillStyle = '#120a08';
      g.beginPath(); g.arc(px, py, 23, 0, 7); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(px + 13, py - 15, 11, 0, 7); g.fill();
      g.restore();
      g.lineWidth = 14;
      g.beginPath();
      g.ellipse(x, y, 64, 57, 0, Math.PI * 1.06, Math.PI * 1.94);
      g.stroke();
    }
    // Thick, nearly straight eyebrows
    const by = FY(happy ? 0.27 : 0.235);
    g.fillStyle = HAIR;
    g.beginPath();
    g.moveTo(x - s * 62, by - 14);
    g.quadraticCurveTo(x + s * 22, by - 34, x + s * 82, by + 20);
    g.quadraticCurveTo(x + s * 20, by - 2, x - s * 60, by + 14);
    g.closePath();
    g.fill();
    g.restore();
  }
  // A wide smile that opens while he talks
  const x = FX(0);
  const y = FY(-0.36);
  const w = 188 - talk * 34;
  const h = 78 + talk * 48;
  const mouth = () => {
    g.beginPath();
    g.moveTo(x - w, y - 14);
    g.quadraticCurveTo(x, y + 12, x + w, y - 14);
    g.quadraticCurveTo(x + w * 0.62, y + h, x, y + h);
    g.quadraticCurveTo(x - w * 0.62, y + h, x - w, y - 14);
    g.closePath();
  };
  g.lineWidth = 20;
  g.strokeStyle = '#b9695a';
  mouth(); g.stroke();
  g.save();
  g.fillStyle = '#5b1b1c';
  mouth(); g.fill(); g.clip();
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(x - w, y - 20);
  g.quadraticCurveTo(x, y + 6, x + w, y - 20);
  g.lineTo(x + w, y + 14);
  g.quadraticCurveTo(x, y + 62, x - w, y + 14);
  g.fill();
  g.restore();
}

function blazerTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const m = 512; // front centre
  g.fillStyle = '#26262e'; g.fillRect(0, 0, 1024, 512);
  const shape = (color, pts) => { g.fillStyle = color; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.fill(); };
  shape('#0b0b0e', [[m - 120, 0], [m + 120, 0], [m, 330]]);
  for (const s of [-1, 1]) {
    shape('#3d3d49', [[m + s * 120, 0], [m + s * 205, 0], [m + s * 222, 120], [m + s * 172, 128], [m + s * 196, 168], [m, 345]]);
  }
  g.strokeStyle = '#1b1b22'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(m, 340); g.lineTo(m, 512); g.stroke();
  g.fillStyle = '#ffcb1f';
  g.beginPath(); g.arc(m + 26, 392, 11, 0, 7); g.fill();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function buildHarshal() {
  const root = new THREE.Group();
  const skin = mat(SKIN, { roughness: 0.65 });
  const dark = mat(0x23232b, { roughness: 0.8 });
  const jacket = mat(0x26262e, { roughness: 0.75 });
  const white = mat(0xffffff);
  const add = (parent, geometry, material, x = 0, y = 0, z = 0, scale = [1, 1, 1]) => {
    const m = mesh(geometry, material);
    m.position.set(x, y, z);
    m.scale.set(...scale);
    parent.add(m);
    return m;
  };
  const ball = (r) => new THREE.SphereGeometry(r, 32, 24);

  const board = add(root, capGeometry(1.25, 1.05), mat(C.blue, { roughness: 0.4 }), 0, -0.38);
  board.scale.y = 0.62;
  const person = new THREE.Group();
  root.add(person);
  for (const s of [-1, 1]) {
    add(person, new THREE.CapsuleGeometry(0.115, 0.2, 6, 20), dark, s * 0.15, 0.24);
    add(person, ball(0.14), white, s * 0.16, 0.09, 0.06, [0.9, 0.6, 1.35]);
  }
  const outline = [[0, 0.36], [0.3, 0.36], [0.33, 0.42], [0.31, 0.62], [0.35, 0.84], [0.31, 0.95], [0.18, 1.02], [0, 1.04]];
  const profile = new THREE.SplineCurve(outline.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40);
  profile.forEach((p) => { p.x = Math.max(0, p.x); });
  const torso = new THREE.LatheGeometry(profile, 64);
  torso.rotateY(Math.PI);
  add(person, torso, new THREE.MeshStandardMaterial({ map: blazerTexture(), roughness: 0.75 }), 0, 0, 0, [1.06, 1, 0.8]);
  add(person, new THREE.CylinderGeometry(0.13, 0.15, 0.2, 24), skin, 0, 1.05);

  const arms = [-1, 1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.33, 0.88, 0);
    add(arm, new THREE.CapsuleGeometry(0.095, 0.27, 6, 20), jacket, 0, -0.17);
    add(arm, ball(0.1), skin, 0, -0.42, 0.01);
    person.add(arm);
    return arm;
  });

  const head = new THREE.Group();
  head.position.y = 1.58;
  person.add(head);
  add(head, headShell(() => 0), skin);
  for (const s of [-1, 1]) add(head, ball(0.115), skin, s * 0.5, -0.03, -0.02, [0.55, 1.15, 0.85]);
  add(head, ball(0.085), skin, 0, -0.04, 0.5, [1.05, 0.95, 0.95]);
  const black = new THREE.Color(HAIR);
  const faded = new THREE.Color(0x4a3428);
  add(head, headShell(hairOffset, {
    nx: 220, ny: 160,
    color: (a, y, c) => c.lerpColors(faded, black, Math.max(smoothstep(y, 0.02, 0.24), smoothstep(Math.abs(a), 1.9, 2.6))),
  }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  add(head, headShell(beardOffset, { nx: 220, ny: 160 }), mat(HAIR, { roughness: 0.85 }));

  const canvas = document.createElement('canvas');
  canvas.width = FACE.w; canvas.height = FACE.h;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const face = new THREE.Mesh(
    headShell((a, y) => Math.max(0.004, beardOffset(a, y) + 0.008), { az: FACE.az, low: FACE.low, high: FACE.high, nx: 60, ny: 60 }),
    new THREE.MeshBasicMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
  );
  head.add(face);

  // A white sticker edge keeps him visible on every section colour.
  const edge = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, depthWrite: false });
  edge.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.045;');
  };
  const solid = [];
  root.traverse((m) => { if (m.isMesh && m !== face) solid.push(m); });
  for (const m of solid) {
    const hull = new THREE.Mesh(m.geometry, m === board ? new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, depthWrite: false }) : edge);
    if (m === board) { hull.scale.set(1.075, 1.2, 1.09); hull.position.y = -0.06; }
    hull.renderOrder = -1;
    m.add(hull);
  }

  let shown = '';
  const expression = (state) => {
    const key = JSON.stringify(state);
    if (key === shown) return;
    shown = key;
    drawFace(canvas.getContext('2d'), state);
    map.needsUpdate = true;
  };
  return { root, board, person, head, arms, expression };
}

/* ---------- Bringing him to life ---------- */

const TEXTY = 'p, li, h2, h3, a, button, input, textarea, label, dt, dd, pre, img, .model canvas, #keyboard';

export function character({ lines, toggle }) {
  const actor = document.querySelector('#harshal');
  const canvas = actor.querySelector('canvas');
  const bubble = document.querySelector('#bubble');
  const touch = matchMedia('(hover: none)').matches;
  const parked = touch || calm; // He stays in the corner instead of following.
  const W = canvas.clientWidth || 150;
  const H = canvas.clientHeight || 190;
  const BUBBLE = 250;

  const scene = makeScene({ sun: [-3, 5, 7], light: 1.7, shadow: 2 });
  scene.traverse((o) => { if (o.isLight) o.castShadow = false; });
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  const him = buildHarshal();
  scene.add(him.root);

  let hidden = false;
  try { hidden = localStorage.getItem('character') === 'hidden'; } catch { /* storage is blocked */ }

  const cursor = { x: innerWidth * 0.72, y: innerHeight * 0.42 };
  const at = { x: innerWidth + W, y: innerHeight * 0.5 };
  const goal = { x: 0, y: 0 };
  let region = { x: 28, y: -60 };
  const tilt = { x: 0, v: 0, to: 0 };
  const hop = { x: 0, v: 0, to: 0 };
  let peek = 0;
  let speaking = 0;  // seconds of mouth movement left
  let showing = false;
  let closeTimer = 0;
  let cheering = 0;
  let nextBlink = 2;
  let idle = 0;
  let clock = 0;

  /* What to say */
  const told = {};
  let lastSpot = '';
  function lineFor(element) {
    for (let e = element?.closest('[data-say]'); e; e = e.parentElement?.closest('[data-say]')) {
      const spot = touch && lines[`${e.dataset.say}-touch`] ? `${e.dataset.say}-touch` : e.dataset.say;
      if (!lines[spot]) continue;
      if (spot !== lastSpot) { told[spot] = told[spot] || 0; }
      const count = told[spot] || 0;
      // Once every line for a spot is used, stay quiet until the visitor has been elsewhere.
      if (spot === lastSpot && count && count % lines[spot].length === 0) return null;
      told[spot] = count + 1;
      lastSpot = spot;
      return lines[spot][count % lines[spot].length];
    }
    return null;
  }
  function say(text, cheer = false) {
    if (!text || hidden) return;
    bubble.textContent = text;
    bubble.classList.remove('open');
    void bubble.offsetWidth; // restart the pop
    bubble.classList.add('open');
    showing = true;
    clearTimeout(closeTimer);
    closeTimer = setTimeout(hush, 2400 + text.length * 55);
    speaking = Math.min(2.6, text.length * 0.04);
    idle = 0;
    if (cheer) { cheering = 1.4; hop.v = 5; }
  }
  const hush = () => { clearTimeout(closeTimer); showing = false; speaking = 0; bubble.classList.remove('open'); };
  function sayFrom(spot, cheer) {
    const list = lines[spot];
    if (!list) return;
    told[spot] = (told[spot] || 0) + 1;
    say(list[(told[spot] - 1) % list.length], cheer);
  }

  /* Where to stand: beside the cursor, on whichever side covers the least content */
  function findSpace() {
    const covers = (x, y) => (document.elementFromPoint(x, y)?.matches(TEXTY) ? 1 : 0);
    let best = null;
    for (const [far, right] of [[0, 1], [0, 0], [1, 1], [1, 0]]) for (const y of [-90, 16, -H - 100]) {
      const x = right ? 28 + far * 110 : -28 - BUBBLE - far * 110;
      const left = cursor.x + x;
      const top = cursor.y + y;
      const bodyLeft = right ? left : left + BUBBLE - W;
      let cost = far * 3 + (right ? 0 : 0.5) + (y === -90 ? 0 : 0.5);
      cost += Math.max(0, 12 - left, left + BUBBLE + 12 - innerWidth) / 6;
      cost += Math.max(0, 70 - top, top + H + 90 - innerHeight) / 6;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) cost += covers(left + 30 + i * 63, top + 25 + j * 40);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) cost += covers(bodyLeft + 30 + i * 45, top + 110 + j * ((H - 40) / 3));
      if (!best || cost < best.cost) best = { x, y, cost };
    }
    region = best;
  }

  let restTimer = 0;
  function rested() {
    if (hidden || document.hidden) return;
    const under = document.elementFromPoint(cursor.x, cursor.y);
    findSpace();
    const text = lineFor(under);
    if (text) say(text);
  }
  if (touch) {
    // On a phone he comments on the section in view when scrolling stops.
    const settle = () => {
      clearTimeout(restTimer);
      restTimer = setTimeout(() => {
        if (hidden || document.activeElement?.matches('input, textarea')) return;
        const text = lineFor(document.elementFromPoint(innerWidth / 2, innerHeight * 0.4));
        if (text) say(text);
      }, 700);
    };
    addEventListener('scroll', () => { idle = 0; settle(); }, { passive: true });
    actor.addEventListener('click', () => {
      idle = 0;
      if (showing) hush(); else sayFrom('tap', true);
    });
  } else {
    let from = { x: 0, y: 0 };
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      cursor.x = e.clientX;
      cursor.y = e.clientY;
      idle = 0;
      if (Math.hypot(cursor.x - from.x, cursor.y - from.y) < 5) return;
      from = { ...cursor };
      clearTimeout(restTimer);
      restTimer = setTimeout(rested, 550);
    }, { passive: true });
    addEventListener('scroll', () => {
      idle = 0;
      clearTimeout(restTimer);
      restTimer = setTimeout(rested, 900);
    }, { passive: true });
    setTimeout(() => { if (!showing) sayFrom('welcome', true); }, 2600);
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape') hush(); });

  function show(on) {
    hidden = !on;
    actor.hidden = bubble.hidden = hidden;
    toggle.textContent = hidden ? 'Show character' : 'Hide character';
    if (hidden) hush();
  }
  toggle.addEventListener('click', () => {
    show(hidden);
    try { localStorage.setItem('character', hidden ? 'hidden' : 'shown'); } catch { /* storage is blocked */ }
    if (!hidden) sayFrom('back', true);
  });
  toggle.hidden = false;
  show(!hidden);

  function place(dt) {
    const typing = document.activeElement?.closest?.('#contact-form') && document.activeElement.matches('input, textarea');
    if (parked) {
      // Between messages on a phone, only his head peeks over the edge.
      peek = ease(peek, touch && !showing && cheering <= 0 ? 0.56 : 0, dt, 7);
      goal.x = innerWidth - W - (touch ? 2 : 16);
      goal.y = innerHeight - H * (1 - peek) - (touch ? 2 : 16);
      if (typing && touch) goal.y = innerHeight + 20;
    } else if (typing) {
      // Stand beside the form while someone writes.
      const r = document.querySelector('#contact-form').getBoundingClientRect();
      goal.x = r.left - W - 24;
      goal.y = clamp(r.top + r.height * 0.35, 150, innerHeight - H - 12);
    } else {
      goal.x = clamp(cursor.x + region.x + (region.x > 0 ? 0 : BUBBLE - W), 4, innerWidth - W - 4);
      goal.y = clamp(cursor.y + region.y + 90, 74, innerHeight - H - 4);
    }
    const before = at.x;
    const rate = calm ? 60 : touch ? 9 : 6.5;
    at.x = ease(at.x, goal.x, dt, rate);
    at.y = ease(at.y, goal.y, dt, rate);
    actor.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0)`;
    if (showing) {
      const bw = bubble.offsetWidth;
      const bh = bubble.offsetHeight;
      const middle = at.x + W / 2;
      // Grow away from the cursor, so the bubble never covers what is being pointed at.
      const lead = parked || typing ? bw - W / 2 : at.x > cursor.x ? 34 : bw - 34;
      const x = clamp(middle - lead, 8, innerWidth - bw - 8);
      const below = at.y - bh - 6 < 68;
      const y = below ? at.y + H + 8 : at.y - bh - 6;
      bubble.classList.toggle('below', below);
      bubble.style.setProperty('--tail', `${clamp(middle - x, 22, bw - 22)}px`);
      bubble.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    }
    return dt ? (at.x - before) / dt : 0;
  }

  addView({
    canvas, scene, camera, always: true,
    layout: () => fitCamera(camera, corners(0.66, 2.36, 0.4, -0.42), [0, 0.12, 1], [0, 0.9, 0], 0.93),
    update(dt) {
      if (hidden) return false;
      idle += dt;
      clock += dt;
      const speed = place(dt);
      if (idle > 12 && Math.abs(speed) < 2) return false; // Nothing is happening, so stop drawing.
      speaking = Math.max(0, speaking - dt);
      cheering = Math.max(0, cheering - dt);

      // He leans into the ride and looks at the cursor.
      tilt.to = calm ? 0 : clamp(-speed / 1500, -0.42, 0.42);
      spring(tilt, dt, 120, 13);
      spring(hop, dt, 150, 11);
      const bob = calm ? 0 : Math.sin(clock * 2.6) * 0.035;
      him.root.position.y = bob;
      him.root.rotation.z = tilt.x;
      him.person.position.y = Math.max(0, hop.x);
      him.person.rotation.y = clamp(speed / 900, -0.7, 0.7);
      const lookX = touch ? -0.35 : clamp((cursor.x - (at.x + W / 2)) / 260, -1, 1);
      const lookY = touch ? -0.2 : clamp((cursor.y - (at.y + H * 0.3)) / 260, -1, 1);
      him.head.rotation.y = ease(him.head.rotation.y, lookX * 0.45 - him.person.rotation.y * 0.5, dt, 8);
      him.head.rotation.x = ease(him.head.rotation.x, lookY * 0.24, dt, 8);
      him.head.rotation.z = ease(him.head.rotation.z, speaking > 0 ? Math.sin(clock * 5) * 0.05 : 0, dt, 8);

      // Arms: wave while talking, both up for a cheer, balancing otherwise.
      const wave = speaking > 0 && !calm ? 2.35 + Math.sin(clock * 11) * 0.28 : speaking > 0 ? 2.3 : 0;
      const balance = 0.28 + Math.min(0.9, Math.abs(speed) / 900);
      him.arms[0].rotation.z = ease(him.arms[0].rotation.z, cheering > 0 ? -2.5 : -balance, dt, 12);
      him.arms[1].rotation.z = ease(him.arms[1].rotation.z, cheering > 0 ? 2.5 : wave || balance, dt, 12);

      if (clock > nextBlink + 0.13) nextBlink = clock + 2 + Math.random() * 3;
      him.expression({
        blink: clock > nextBlink,
        happy: cheering > 0,
        talk: speaking > 0 ? Math.round(Math.abs(Math.sin(clock * 9)) * 4) / 4 : 0,
        lookX: Math.round(lookX * 8) / 8,
        lookY: Math.round(lookY * 8) / 8,
      });
      return true;
    },
  });

  return { react: sayFrom, hop: () => { if (!hidden && !calm) { hop.v = 3.4; idle = 0; } } };
}
