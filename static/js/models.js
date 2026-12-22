// Four small working models, one for each project. Each returns an action for its button.
import * as THREE from 'three';
import { C, addView, box, corners, ease, fitCamera, leanToPointer, makeScene, mat, mesh, spring, textPlane, wait } from './stage.js';

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ChronoCampus: rooms across, periods down. Close a room and its lectures move
// to rooms that are free in the same period, so nothing ever clashes.
export function timetable(canvas, say) {
  const ROOMS = 5;
  const PERIODS = 5;
  const scene = makeScene({ shadow: 5 });
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
  const g = new THREE.Group();
  scene.add(g);
  const lean = leanToPointer(canvas, g, 0.22, -0.32);

  const base = box(5.9, 0.3, 6.3, mat(C.white), 0.14);
  base.position.set(0, -0.15, 0.42);
  g.add(base);
  const px = (room) => (room - 2) * 1.08;
  const pz = (period) => (period - 2) * 1.08 + 0.2;

  const lanes = [];
  const slotMaterial = mat(C.ice, { roughness: 0.9 });
  for (let r = 0; r < ROOMS; r++) {
    for (let p = 0; p < PERIODS; p++) {
      const slot = box(0.98, 0.04, 0.98, slotMaterial, 0.02);
      slot.position.set(px(r), 0.01, pz(p));
      g.add(slot);
    }
    const lane = box(1.04, 0.05, 5.4, mat(C.coral, { transparent: true, opacity: 0 }), 0.02);
    lane.castShadow = false;
    lane.position.set(px(r), 0.025, 0.2);
    lanes.push(lane);
    g.add(lane);
    const label = textPlane(`Room ${r + 1}`, 1, 0.36, { size: 0.72 });
    label.position.set(px(r), 0.012, 3.2);
    g.add(label);
  }

  const colors = [C.yellow, C.blue, C.sky];
  const lectures = [];
  for (let p = 0; p < PERIODS; p++) {
    shuffle([0, 1, 2, 3, 4]).slice(0, 3 + (p % 2)).forEach((room, i) => {
      const m = box(0.86, 0.42, 0.86, mat(colors[(p + i) % 3], { roughness: 0.4 }), 0.1);
      const l = { m, room, p, from: room, t: 1, wait: 0 };
      m.position.set(px(room), 0.24, pz(p));
      lectures.push(l);
      g.add(m);
    });
  }

  let closed = -1;
  addView({
    canvas, scene, camera,
    layout: () => fitCamera(camera, corners(2.95, 0.5, 3.6, -0.3), [0, 0.85, 1], [0, 0, 0.2], 0.88, -0.32),
    update(dt) {
      lean(dt);
      lanes.forEach((lane, r) => { lane.material.opacity = ease(lane.material.opacity, r === closed ? 0.95 : 0, dt); });
      for (const l of lectures) {
        if (l.t >= 1) continue;
        if (l.wait > 0) { l.wait -= dt; l.m.position.y = 0.24 + 0.12 * Math.abs(Math.sin(l.wait * 18)); continue; }
        l.t = Math.min(1, l.t + dt * 1.7);
        const e = l.t * l.t * (3 - 2 * l.t);
        l.m.position.x = px(l.from) + (px(l.room) - px(l.from)) * e;
        l.m.position.y = 0.24 + Math.sin(Math.PI * e) * 1.3;
      }
    },
  });

  return async () => {
    const busiest = [0, 1, 2, 3, 4].filter((r) => r !== closed)
      .sort((a, b) => lectures.filter((l) => l.room === b).length - lectures.filter((l) => l.room === a).length)[0];
    closed = busiest;
    const moving = lectures.filter((l) => l.room === closed);
    moving.forEach((l, i) => {
      const taken = lectures.filter((o) => o.p === l.p).map((o) => o.room);
      l.from = l.room;
      l.room = shuffle([0, 1, 2, 3, 4].filter((r) => r !== closed && !taken.includes(r)))[0];
      l.t = 0;
      l.wait = 0.55 + i * 0.16;
    });
    say(`Room ${closed + 1} is closed. Moving its lectures.`);
    await wait(1700);
    say(`Room ${closed + 1} is closed. ${moving.length} ${moving.length === 1 ? 'lecture' : 'lectures'} moved, no clashes.`);
  };
}

// CrimeSketch ID: a pencil sketch passes a line of busts until one matches.
const PEOPLE = [
  { hair: 'short', beard: false, glasses: true, width: 1 },
  { hair: 'bun', beard: false, glasses: false, width: 0.9 },
  { hair: 'flat', beard: true, glasses: false, width: 1.08 },
  { hair: 'long', beard: false, glasses: true, width: 0.92 },
  { hair: 'none', beard: true, glasses: false, width: 1.02 },
];

function bust(who) {
  const g = new THREE.Group();
  const plaster = mat(0xf4f7ff, { roughness: 0.75 });
  const dark = mat(C.ink, { roughness: 0.7 });
  const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const b = mesh(new THREE.SphereGeometry(r, 40, 28), m);
    b.position.set(x, y, z);
    b.scale.set(sx, sy, sz);
    g.add(b);
    return b;
  };
  const w = who.width;
  ball(0.42, plaster, 0, 1.12, 0, w, 1.18, 1);
  ball(0.31, plaster, 0, 0.88, 0.07, w * 1.02, 0.9, 0.95);
  for (const s of [-1, 1]) {
    ball(0.09, plaster, s * 0.42 * w, 1.08, 0, 0.6, 1.2, 1);
    ball(0.045, dark, s * 0.15 * w, 1.15, 0.395);
  }
  const nose = mesh(new THREE.ConeGeometry(0.065, 0.2, 20), plaster);
  nose.position.set(0, 1.05, 0.44);
  nose.rotation.x = -0.25;
  g.add(nose);
  const neck = mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.4, 32), plaster);
  neck.position.y = 0.55;
  g.add(neck);
  ball(0.5, plaster, 0, 0.22, 0, 1.05, 0.5, 0.6);

  const cap = (r, angle, tilt = -0.42) => {
    const c = mesh(new THREE.SphereGeometry(r, 40, 24, 0, Math.PI * 2, 0, angle), mat(C.ink, { roughness: 0.7, side: THREE.DoubleSide }));
    c.position.set(0, 1.14, -0.01);
    c.scale.set(w, 1.16, 1.02);
    c.rotation.x = tilt;
    g.add(c);
  };
  if (who.hair === 'short') cap(0.455, 1.3);
  if (who.hair === 'bun') { cap(0.45, 1.35); ball(0.18, dark, 0, 1.7, -0.14); }
  if (who.hair === 'flat') {
    cap(0.45, 1.2);
    const t = box(0.72 * w, 0.28, 0.66, dark, 0.09);
    t.position.set(0, 1.56, -0.05);
    g.add(t);
  }
  if (who.hair === 'long') { cap(0.47, 1.4); ball(0.42, dark, 0, 0.92, -0.16, 1.15 * w, 1.25, 0.75); }
  if (who.beard) {
    const b = ball(0.33, dark, 0, 0.83, 0.075, w * 1.02, 0.78, 0.98);
    b.geometry = new THREE.SphereGeometry(0.33, 40, 24, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.54);
  }
  if (who.glasses) {
    for (const s of [-1, 1]) {
      const ring = mesh(new THREE.TorusGeometry(0.115, 0.022, 12, 36), mat(C.blue));
      ring.position.set(s * 0.15, 1.15, 0.43);
      g.add(ring);
    }
    const bridge = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.08), mat(C.blue));
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 1.16, 0.445);
    g.add(bridge);
  }
  return g;
}

function drawSketch(g, who) {
  const S = 512;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, S, S * 1.2);
  g.save();
  g.translate(S / 2, 300);
  g.strokeStyle = '#0f1b3d';
  g.lineCap = g.lineJoin = 'round';
  const w = who.width;
  // Several loose passes make each line look hand drawn.
  const pencil = (path, width = 5) => {
    for (let i = 0; i < 3; i++) {
      g.save();
      g.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7);
      g.lineWidth = width;
      g.globalAlpha = 0.65;
      g.beginPath();
      path();
      g.stroke();
      g.restore();
    }
  };
  const hatch = (x0, x1, y0, y1) => {
    for (let x = x0; x < x1; x += 11) pencil(() => { g.moveTo(x, y0 + Math.random() * 14); g.lineTo(x + 14, y1 - Math.random() * 14); }, 4);
  };
  if (who.hair === 'long') hatch(-165 * w, -125 * w, -90, 170), hatch(110 * w, 150 * w, -90, 170);
  pencil(() => g.ellipse(0, 0, 130 * w, 168, 0, 0, 7));
  if (who.hair !== 'none') pencil(() => { g.moveTo(-126 * w, -40); g.quadraticCurveTo(0, -120, 126 * w, -40); });
  if (who.hair === 'short' || who.hair === 'long' || who.hair === 'bun') hatch(-95 * w, 85 * w, -160, -85);
  if (who.hair === 'flat') { pencil(() => g.roundRect(-120 * w, -215, 240 * w, 110, 24)); hatch(-105 * w, 95 * w, -205, -90); }
  if (who.hair === 'bun') { pencil(() => g.arc(0, -205, 48, 0, 7)); hatch(-30, 22, -235, -175); }
  for (const s of [-1, 1]) {
    pencil(() => g.ellipse(s * 50, -10, 17, 9, 0, 0, 7));
    pencil(() => { g.moveTo(s * 26, -42); g.lineTo(s * 78, -46); });
    if (who.glasses) pencil(() => g.arc(s * 52, -8, 40, 0, 7), 7);
  }
  pencil(() => { g.moveTo(6, 0); g.lineTo(-14, 48); g.lineTo(12, 52); });
  pencil(() => { g.moveTo(-36, 92); g.quadraticCurveTo(0, 104, 36, 92); });
  if (who.beard) hatch(-88 * w, 78 * w, 98, 160);
  g.restore();
}

export function faces(canvas, say) {
  const scene = makeScene({ shadow: 5, sun: [-3, 7, 7] });
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 80);
  const g = new THREE.Group();
  scene.add(g);
  const lean = leanToPointer(canvas, g, 0.14);

  const people = PEOPLE.map((who, i) => {
    const x = (i - 2) * 1.3;
    const block = box(1.12, 0.6, 1.12, mat(C.blue, { roughness: 0.45 }), 0.12);
    const b = bust(who);
    const holder = new THREE.Group();
    block.position.y = 0.3;
    b.position.y = 0.58;
    holder.add(block, b);
    holder.position.set(x, 0, -0.4);
    g.add(holder);
    return { who, x, holder, block, b, s: { x: 0, v: 0, to: 0 }, color: new THREE.Color(C.blue) };
  });
  const base = box(7.1, 0.24, 3.6, mat(C.white), 0.12);
  base.position.set(0, -0.12, 0.35);
  g.add(base);

  const paper = document.createElement('canvas');
  paper.width = 512;
  paper.height = 614;
  const map = new THREE.CanvasTexture(paper);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const card = new THREE.Group();
  const board = box(1.3, 1.54, 0.08, mat(C.yellow), 0.04);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.39), new THREE.MeshStandardMaterial({ map, roughness: 0.95 }));
  sheet.position.z = 0.045;
  card.add(board, sheet);
  card.rotation.x = -0.35;
  card.scale.setScalar(1.15);
  card.position.set(0, 0.84, 1.5);
  g.add(card);

  let target = 0;
  let goal = 0;
  function newSketch(not) {
    target = shuffle([0, 1, 2, 3, 4].filter((i) => i !== not))[0];
    drawSketch(paper.getContext('2d'), PEOPLE[target]);
    map.needsUpdate = true;
  }
  newSketch(-1);

  const blue = new THREE.Color(C.blue);
  const yellow = new THREE.Color(C.yellow);
  addView({
    canvas, scene, camera,
    layout: () => fitCamera(camera, corners(3.6, 2.75, 1.4), [0, 0.42, 1], [0, 1.05, 0], 0.92),
    update(dt) {
      lean(dt);
      card.position.x = ease(card.position.x, goal, dt, 9);
      for (const p of people) {
        p.holder.position.y = spring(p.s, dt, 160, 13);
        p.block.material.color.lerp(p.color, 1 - Math.exp(-8 * dt));
      }
    },
  });

  let first = true;
  return async () => {
    people.forEach((p) => { p.s.to = 0; p.color = blue; });
    if (!first) newSketch(target);
    first = false;
    say('Comparing the sketch with each stored face.');
    for (const p of people) {
      goal = p.x;
      p.s.to = 0.12;
      await wait(430);
      p.s.to = 0;
    }
    const found = people[target];
    goal = found.x;
    await wait(350);
    found.s.to = 0.42;
    found.color = yellow;
    say('Match found. The closest stored face is raised.');
  };
}

// PropVista: listings wait as plain plots until an admin approves them.
export function estate(canvas, say) {
  const scene = makeScene({ shadow: 5.5 });
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 80);
  const g = new THREE.Group();
  scene.add(g);
  const lean = leanToPointer(canvas, g, 0.25, 0.5);

  const land = box(6.9, 0.36, 5.4, mat(0x35b58a, { roughness: 0.9 }), 0.16);
  land.position.y = -0.18;
  g.add(land);
  const road = mat(C.ink, { roughness: 0.95 });
  for (const [w, d, x, z] of [[6.9, 0.42, 0, -0.87], [6.9, 0.42, 0, 0.87], [0.42, 5.4, 0, 0]]) {
    const r = box(w - 0.02, 0.03, d - (d > 1 ? 0.02 : 0), road, 0.01);
    r.position.set(x, 0.006, z);
    g.add(r);
  }

  const glass = mat(C.sky, { roughness: 0.15 });
  const wood = mat(C.ink);
  const roofs = [C.coral, C.blue, C.yellow];
  function house(i) {
    const h = new THREE.Group();
    const big = i % 5 === 2;
    const wall = mat(C.white, { roughness: 0.75 });
    const roofMaterial = mat(roofs[i % 3], { roughness: 0.55 });
    if (big) {
      const tower = box(0.8, 1.7, 0.8, wall, 0.04);
      tower.position.y = 0.85;
      h.add(tower);
      const lid = box(0.92, 0.12, 0.92, roofMaterial, 0.04);
      lid.position.y = 1.74;
      h.add(lid);
      for (let f = 0; f < 4; f++) for (const x of [-0.2, 0.2]) {
        const win = box(0.2, 0.22, 0.04, glass, 0.01);
        win.position.set(x, 0.38 + f * 0.36, 0.41);
        const side = win.clone();
        side.position.set(0.41, 0.38 + f * 0.36, x);
        side.rotation.y = Math.PI / 2;
        h.add(win, side);
      }
    } else {
      const body = box(0.94, 0.56, 0.76, wall, 0.03);
      body.position.y = 0.28;
      const shape = new THREE.Shape([new THREE.Vector2(-0.48, 0), new THREE.Vector2(0.48, 0), new THREE.Vector2(0, 0.46)]);
      const roof = mesh(new THREE.ExtrudeGeometry(shape, { depth: 1.04, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 2 }), roofMaterial);
      roof.rotation.y = Math.PI / 2;
      roof.position.set(-0.52, 0.56, 0);
      const door = box(0.17, 0.32, 0.04, wood, 0.01);
      door.position.set(-0.2, 0.17, 0.39);
      const win = box(0.26, 0.2, 0.04, glass, 0.01);
      win.position.set(0.2, 0.32, 0.39);
      const side = box(0.04, 0.2, 0.26, glass, 0.01);
      side.position.set(0.48, 0.32, 0);
      h.add(body, roof, door, win, side);
    }
    return h;
  }

  const lots = [];
  const plot = mat(0x8fe0c0, { roughness: 1 });
  const leaf = mat(0x14795a, { roughness: 0.9 });
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
    const i = row * 4 + col;
    const x = [-2.65, -1.0, 1.0, 2.65][col];
    const z = (row - 1) * 1.76;
    const pad = box(1.36, 0.05, 1.12, plot, 0.02);
    pad.position.set(x, 0.02, z);
    const h = house(i);
    h.position.set(x, 0.04, z);
    const sign = new THREE.Group();
    const post = box(0.05, 0.44, 0.05, wood, 0.01);
    post.position.y = 0.22;
    const plate = box(0.5, 0.28, 0.05, mat(C.yellow), 0.03);
    plate.position.y = 0.5;
    sign.add(post, plate);
    sign.position.set(x, 0.04, z);
    g.add(pad, h, sign);
    const tree = mesh(new THREE.IcosahedronGeometry(0.15, 2), leaf);
    tree.position.set(x - 0.58, 0.2, z + 0.44);
    g.add(tree);
    lots.push({ h, sign, live: false, s: { x: 0, v: 0, to: 0 } });
  }
  const order = [2, 5, 11, 0, 7, 9, 4, 3, 8, 6, 1, 10];
  let count = 7;
  order.forEach((lot, i) => { if (i < count) Object.assign(lots[lot].s, { x: 1, to: 1 }); });

  addView({
    canvas, scene, camera,
    layout: () => fitCamera(camera, corners(3.45, 0.9, 2.7, -0.36), [0, 0.8, 1], [0, 0.25, 0], 0.92, 0.5),
    update(dt) {
      lean(dt);
      for (const lot of lots) {
        const x = spring(lot.s, dt, 170, 13);
        lot.h.visible = x > 0.02;
        lot.h.scale.set(Math.max(0.01, 0.6 + 0.4 * x), Math.max(0.01, x), Math.max(0.01, 0.6 + 0.4 * x));
        lot.sign.visible = x < 0.5;
        lot.sign.scale.setScalar(Math.max(0.01, 1 - 2 * Math.max(0, x)));
      }
    },
  });

  return async () => {
    if (count === order.length) {
      count = 4;
      order.forEach((lot, i) => { lots[lot].s.to = i < count ? 1 : 0; });
      say('New listings came in. 4 of 12 are live and 8 are waiting.');
      return;
    }
    lots[order[count++]].s.to = 1;
    say(count === 12 ? 'Listing approved. All 12 are live.' : `Listing approved. ${count} of 12 are live.`);
  };
}

// Fixora: a flat reports a fault, a worker is assigned and the light comes back.
export function tower(canvas, say) {
  const FLOORS = 5;
  const FLATS = 5;
  const scene = makeScene({ shadow: 5.5, sun: [-4, 8, 8] });
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 80);
  const g = new THREE.Group();
  scene.add(g);
  const lean = leanToPointer(canvas, g, 0.24, -0.42);

  const ground = box(7, 0.26, 4, mat(C.white), 0.13);
  ground.position.set(0, -0.13, 0.3);
  const block = box(5.5, 5, 1.6, mat(C.blue, { roughness: 0.6 }), 0.12);
  block.position.y = 2.5;
  const roof = box(5.8, 0.18, 1.9, mat(C.ink), 0.06);
  roof.position.y = 5.05;
  g.add(ground, block, roof);

  const px = (i) => (i - 2) * 1.02;
  const py = (f) => 0.62 + f * 0.95;
  const flats = [];
  const rail = mat(C.white);
  for (let f = 0; f < FLOORS; f++) for (let i = 0; i < FLATS; i++) {
    const material = mat(C.yellow, { emissive: C.yellow, emissiveIntensity: 0.12, roughness: 0.4 });
    const pane = box(0.7, 0.58, 0.08, material, 0.04);
    pane.position.set(px(i), py(f), 0.81);
    const ledge = box(0.82, 0.07, 0.2, rail, 0.02);
    ledge.position.set(px(i), py(f) - 0.35, 0.88);
    g.add(pane, ledge);
    flats.push({ f, i, material, number: (f + 1) * 100 + i + 1, broken: false });
  }

  const lift = new THREE.Group();
  const tray = box(0.94, 0.3, 0.46, mat(C.white, { roughness: 0.4 }), 0.06);
  const body = mesh(new THREE.CapsuleGeometry(0.15, 0.2, 8, 20), mat(C.coral));
  body.position.y = 0.32;
  const head = mesh(new THREE.SphereGeometry(0.13, 24, 18), mat(0xf4f7ff));
  head.position.y = 0.66;
  const hat = mesh(new THREE.SphereGeometry(0.155, 24, 12, 0, 7, 0, 1.5), mat(C.yellow, { side: THREE.DoubleSide }));
  hat.position.y = 0.69;
  lift.add(tray, body, head, hat);
  lift.position.set(px(0), 0.18, 1.5);
  g.add(lift);
  const cables = [-0.42, 0.42].map((x) => {
    const c = mesh(new THREE.CylinderGeometry(0.014, 0.014, 1), mat(C.ink));
    c.userData.x = x;
    g.add(c);
    return c;
  });
  const arm = box(1.05, 0.12, 1.25, mat(C.ink), 0.04);
  arm.position.set(0, 5.2, 1.1);
  g.add(arm);

  const goal = { x: px(0), y: 0.18 };
  const good = new THREE.Color(C.yellow);
  const bad = new THREE.Color(C.coral);
  addView({
    canvas, scene, camera,
    layout: () => fitCamera(camera, corners(3.5, 5.3, 2.3, -0.26), [0, 0.28, 1], [0, 2.45, 0], 0.9, -0.42),
    update(dt, time) {
      lean(dt);
      lift.position.x = ease(lift.position.x, goal.x, dt, 3.6);
      lift.position.y = ease(lift.position.y, goal.y, dt, 3.6);
      arm.position.x = lift.position.x;
      for (const c of cables) {
        const top = 5.2;
        const low = lift.position.y;
        c.scale.y = top - low;
        c.position.set(lift.position.x + c.userData.x, (top + low) / 2, 1.5);
      }
      for (const flat of flats) {
        const c = flat.broken ? bad : good;
        flat.material.color.lerp(c, 0.2);
        flat.material.emissive.copy(flat.material.color);
        flat.material.emissiveIntensity = flat.broken ? 0.45 + 0.35 * Math.sin(time * 5) : 0.12;
      }
    },
  });

  let previous = null;
  return async () => {
    const flat = shuffle(flats.filter((f) => f !== previous && f.f > 0))[0];
    previous = flat;
    flat.broken = true;
    say(`Flat ${flat.number} has submitted a complaint.`);
    await wait(1100);
    say(`A worker is assigned to flat ${flat.number}.`);
    goal.x = px(flat.i);
    goal.y = py(flat.f) - 0.62;
    await wait(1900);
    flat.broken = false;
    say(`Flat ${flat.number} is resolved.`);
  };
}
