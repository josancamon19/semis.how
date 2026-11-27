import * as THREE from 'three';
import { solid, inkLine, addEdges, canvasTexture, makeCanvas } from './palette.js';
import { span, lerp, clamp, smoothstep, easeInOutCubic, rng } from '../lib/util.js';

const V3 = THREE.Vector3;
const v = (x, y, z) => new V3(x, y, z);

// ---------------------------------------------------------------------------------
// Where the rack ends up. Two things, drawn at two scales and swapped in the dark:
//
//   outside  the Stargate campus at Abilene, Texas, as a site model on a base board.
//            One unit of the model is ten metres. Eight buildings stand where they
//            really do: two to the north, four in a row to the south, two to the west.
//            Each is four data halls round a central utility block. The positions and
//            sizes come from OpenStreetMap footprints and Crusoe's and Oracle's
//            published figures; where the chillers and generators sit is a guess.
//   inside   one aisle of one hall, at the scale of a person: racks either side.
// ---------------------------------------------------------------------------------
const S = 0.1; // model scale: the whole campus fits the stage's light and shadow
const HALL = { w: 8.1, h: 1.4, d: 12.2 }; // one data hall: 81 m by 122 m
const HUB = { w: 10.1, h: 1.75, d: 8.6 }; // the utility block the four halls share
const HALL_AT = [
  [-5.45, -10.4],
  [5.45, -10.4],
  [-5.45, 10.4],
  [5.45, 10.4],
];
// building centres, east and south positive, measured from the middle of the campus
const BUILDINGS = [
  [47.0, -45.5],
  [72.3, -45.5],
  [-0.9, 22.2],
  [28.2, 22.2],
  [57.3, 22.2],
  [86.4, 22.2],
  [-84.5, 38.8],
  [-53.5, 38.8],
];
const OPEN = { b: 4, h: 3 }; // the hall whose roof comes off
const BASE = { w: 216, d: 134, x: 3, z: -3 };

// when each part of the first step begins
const T = { near: 0.2, lift: 0.42, dive: 0.58, swap: 0.665, lit: 0.72 };

function fanTexture() {
  // the top of a chiller: a row of fans
  const [cv, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#aeb7bc';
  ctx.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 6; i++) {
    const x = 23 + i * 42;
    ctx.fillStyle = '#3d454c';
    ctx.beginPath();
    ctx.arc(x, 32, 17, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#14171a';
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 0, 256, 64);
  return canvasTexture(cv);
}

function sideTexture(fill, w = 128, h = 32) {
  const [cv, ctx] = makeCanvas(w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(20,23,26,0.75)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, w, h);
  return canvasTexture(cv);
}

function rowTexture() {
  // a row of racks seen from above: cabinet after cabinet
  const [cv, ctx] = makeCanvas(32, 512);
  ctx.fillStyle = '#262b31';
  ctx.fillRect(0, 0, 32, 512);
  ctx.strokeStyle = '#59626a';
  ctx.lineWidth = 1;
  for (let y = 0; y < 512; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(32, y);
    ctx.stroke();
  }
  return canvasTexture(cv);
}

function rackTextures(seed) {
  // the front of one rack, and the lights on it
  const W = 192;
  const H = 640;
  const [cv, ctx] = makeCanvas(W, H);
  const [ev, etx] = makeCanvas(W, H);
  const rand = rng(seed);
  ctx.fillStyle = '#14171a';
  ctx.fillRect(0, 0, W, H);
  etx.fillStyle = '#000';
  etx.fillRect(0, 0, W, H);
  for (let k = 0; k < 24; k++) {
    const y = 18 + k * 25;
    const kind = k < 2 || k > 21 ? 'power' : k >= 10 && k <= 12 ? 'switch' : 'compute';
    ctx.fillStyle = kind === 'switch' ? '#3a4651' : kind === 'power' ? '#4a4034' : '#262b31';
    ctx.fillRect(14, y, W - 28, 20);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    for (let x = 44; x < W - 44; x += 7) ctx.fillRect(x, y + 6, 4, 8);
    const n = kind === 'switch' ? 12 : 3;
    for (let i = 0; i < n; i++) {
      const x = kind === 'switch' ? 30 + i * 11 : 22 + i * 6;
      const color = rand() > 0.22 ? '#7dffb5' : '#ffd24a';
      for (const c of [ctx, etx]) {
        c.fillStyle = color;
        c.fillRect(x, y + 3, 4, 4);
      }
    }
  }
  ctx.strokeStyle = '#59626a';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, W - 4, H - 4);
  return [canvasTexture(cv), canvasTexture(ev)];
}

function floorTexture() {
  const [cv, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#2a2f35';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#1b1f23';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 128, 128);
  ctx.fillStyle = '#343a41';
  for (let x = 18; x < 128; x += 24) for (let y = 18; y < 128; y += 24) ctx.fillRect(x, y, 6, 6);
  return canvasTexture(cv, { repeat: true });
}

export function createDatacenter() {
  const group = new THREE.Group();
  const edge = inkLine(0.5);
  const softEdge = inkLine(0.28);
  const paleEdge = inkLine(0.4, 0x9aa5ad);

  const mat = {
    land: solid(0x9d977a, { roughness: 0.95 }),
    landSide: solid(0x77735d, { roughness: 0.95 }),
    pad: solid(0xb4babc, { roughness: 0.9 }),
    road: solid(0x626c73, { roughness: 0.9 }),
    wall: solid(0xf4f6f5, { roughness: 0.7 }),
    roof: solid(0xdfe4e5, { roughness: 0.8 }),
    trim: solid(0x4d565f, { roughness: 0.6, metalness: 0.2 }),
    steel: solid(0xaab3b9, { roughness: 0.4, metalness: 0.6 }),
    dark: solid(0x3d444b, { roughness: 0.6, metalness: 0.2 }),
    gravel: solid(0xa9a595, { roughness: 1 }),
    pipe: solid(0x4f86bb, { roughness: 0.5, metalness: 0.3 }),
    stack: solid(0x8d969c, { roughness: 0.5, metalness: 0.4 }),
    floor: solid(0x30363c, { roughness: 0.7 }),
    ink: solid(0x14171a, { roughness: 0.8 }),
    figure: solid(0x4a535b, { roughness: 0.8 }),
  };

  // ================= outside =================
  const outside = new THREE.Group();
  outside.scale.setScalar(S);
  outside.position.set(-BASE.x * S, 0, -BASE.z * S);
  group.add(outside);
  const box = (parent, w, h, d, x, y, z, material, o = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = o.shadow !== false;
    m.receiveShadow = true;
    if (o.edges !== false) addEdges(m, o.edge || edge);
    m.raycast = () => {};
    parent.add(m);
    return m;
  };
  const cyl = (parent, r, h, x, y, z, material, o = {}) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(o.top ?? r, r, h, o.seg || 16), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    if (o.edges) addEdges(m, softEdge, 40);
    m.raycast = () => {};
    parent.add(m);
    return m;
  };
  const m4 = new THREE.Matrix4();

  // the base board the model stands on, and the roads across it
  box(outside, BASE.w, 0.9, BASE.d, BASE.x, -0.45, BASE.z, [mat.landSide, mat.landSide, mat.land, mat.landSide, mat.landSide, mat.landSide], { shadow: false });
  const road = { shadow: false, edges: false };
  box(outside, 204, 0.05, 2.6, 2, 0.025, -9, mat.road, road); // the spine, east to west
  box(outside, 2.6, 0.05, 56, 26, 0.025, -37, mat.road, road);
  box(outside, 2.6, 0.05, 72, 100, 0.025, -27, mat.road, road);
  box(outside, 2.6, 0.05, 70, 14, 0.025, 26, mat.road, road);
  box(outside, 2.6, 0.05, 70, 71.8, 0.025, 26, mat.road, road);
  box(outside, 2.6, 0.05, 66, -69, 0.025, 24, mat.road, road);
  box(outside, 118, 0.05, 2.2, 43, 0.025, 61, mat.road, road);

  // chillers and generators are drawn once and placed everywhere
  const chillSide = solid(0xffffff, { map: sideTexture('#b4bcc1'), roughness: 0.6, metalness: 0.2 });
  const chillTop = solid(0xffffff, { map: fanTexture(), roughness: 0.6 });
  const PER_ROW_OUT = 10;
  const chillers = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.42, 0.66), [chillSide, chillSide, chillTop, chillSide, chillSide, chillSide], BUILDINGS.length * 4 * 2 * PER_ROW_OUT);
  const genSide = solid(0xffffff, { map: sideTexture('#6f7a82', 96, 32), roughness: 0.6, metalness: 0.2 });
  const gens = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.42, 1.25), genSide, BUILDINGS.length * 8);
  for (const im of [chillers, gens]) {
    im.castShadow = im.receiveShadow = true;
    im.raycast = () => {};
    outside.add(im);
  }
  let ci = 0;
  let gi = 0;
  let openRoof = null;
  BUILDINGS.forEach(([bx, bz], n) => {
    const b = new THREE.Group();
    b.position.set(bx, 0, bz);
    outside.add(b);
    box(b, 29.5, 0.06, 35, 0, 0.03, 0, mat.pad, { shadow: false, edge: softEdge });
    // the utility block in the middle, with its backup generators either side
    box(b, HUB.w, HUB.h, HUB.d, 0, HUB.h / 2, 0, mat.wall);
    box(b, HUB.w - 1.2, 0.2, HUB.d - 1.2, 0, HUB.h + 0.1, 0, mat.roof, { edge: softEdge });
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) gens.setMatrixAt(gi++, m4.makeTranslation(bx + sx * (HUB.w / 2 + 0.75), 0.27, bz - 2.55 + i * 1.7));
    HALL_AT.forEach(([hx, hz], k) => {
      const hall = new THREE.Group();
      hall.position.set(hx, 0, hz);
      b.add(hall);
      const opened = n === OPEN.b && k === OPEN.h;
      if (opened) {
        // four walls and a floor, so the roof can come off
        const t = 0.12;
        box(hall, HALL.w, 0.06, HALL.d, 0, 0.09, 0, mat.floor, { shadow: false, edges: false });
        box(hall, HALL.w, HALL.h, t, 0, HALL.h / 2, -HALL.d / 2 + t / 2, mat.wall);
        box(hall, HALL.w, HALL.h, t, 0, HALL.h / 2, HALL.d / 2 - t / 2, mat.wall);
        box(hall, t, HALL.h, HALL.d - 2 * t, -HALL.w / 2 + t / 2, HALL.h / 2, 0, mat.wall);
        box(hall, t, HALL.h, HALL.d - 2 * t, HALL.w / 2 - t / 2, HALL.h / 2, 0, mat.wall);
      } else box(hall, HALL.w, HALL.h, HALL.d, 0, HALL.h / 2, 0, mat.wall);
      // the roof, with a line of vents along it
      const roof = new THREE.Group();
      box(roof, HALL.w + 0.2, 0.14, HALL.d + 0.2, 0, HALL.h + 0.07, 0, mat.roof);
      for (let i = 0; i < 5; i++) box(roof, 0.9, 0.18, 0.9, 0, HALL.h + 0.23, -4.4 + i * 2.2, mat.steel, { edge: softEdge });
      hall.add(roof);
      if (opened) openRoof = roof;
      // outside its long wall: the water main, and two rows of chillers
      const out = Math.sign(hx);
      box(hall, 0.22, 0.22, HALL.d - 1, out * (HALL.w / 2 + 0.3), 0.3, 0, mat.pipe, { edge: softEdge });
      for (let r = 0; r < 2; r++) {
        for (let i = 0; i < PER_ROW_OUT; i++) {
          m4.makeTranslation(bx + hx + out * (HALL.w / 2 + 1.55 + r * 1.95), 0.27, bz + hz - HALL.d / 2 + 0.85 + (i * (HALL.d - 1.7)) / (PER_ROW_OUT - 1));
          chillers.setMatrixAt(ci++, m4);
        }
      }
    });
  });
  chillers.instanceMatrix.needsUpdate = true;
  gens.instanceMatrix.needsUpdate = true;

  // inside the open hall: row after row of racks, in pairs, back to back
  const OB = BUILDINGS[OPEN.b];
  const OH = { x: OB[0] + HALL_AT[OPEN.h][0], z: OB[1] + HALL_AT[OPEN.h][1] };
  const ROWS = 24;
  const rowTop = solid(0xffffff, { map: rowTexture(), roughness: 0.6 });
  const rowSide = solid(0x1d2126, { roughness: 0.6 });
  const rows = new THREE.InstancedMesh(new THREE.BoxGeometry(6.7, 0.32, 0.16), [rowSide, rowSide, rowTop, rowSide, rowSide, rowSide], ROWS);
  rows.raycast = () => {};
  for (let i = 0; i < ROWS; i++) rows.setMatrixAt(i, m4.makeTranslation(OH.x, 0.28, OH.z - HALL.d / 2 + 0.75 + Math.floor(i / 2) * 0.94 + (i % 2) * 0.3));
  outside.add(rows);

  // the substation: power from the Texas grid comes in here
  const SUB = { x: 6.6, z: -34.4 };
  const sub = new THREE.Group();
  sub.position.set(SUB.x, 0, SUB.z);
  outside.add(sub);
  box(sub, 19, 0.08, 30.5, 0, 0.04, 0, mat.gravel, { shadow: false, edge: softEdge });
  for (let i = 0; i < 5; i++) {
    const z = -11 + i * 5.5;
    box(sub, 2.2, 1.4, 1.6, 4.6, 0.78, z, mat.dark);
    box(sub, 0.6, 1.1, 1.9, 6.1, 0.63, z, mat.steel, { edge: softEdge });
    for (const dz of [-0.5, 0, 0.5]) cyl(sub, 0.1, 0.75, 4.6, 1.85, z + dz, mat.steel);
  }
  const lineSet = (pts, opacity) => {
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), inkLine(opacity));
    l.raycast = () => {};
    return l;
  };
  // gantries and pylons, drawn as lines
  const gantryPts = [];
  for (const x of [-5.5, -1.5]) {
    for (const z of [-12, -4, 4, 12]) gantryPts.push(v(x - 0.6, 0, z), v(x, 3.0, z), v(x + 0.6, 0, z), v(x, 3.0, z));
    gantryPts.push(v(x, 3.0, -12), v(x, 3.0, 12), v(x, 2.5, -12), v(x, 2.5, 12));
  }
  sub.add(lineSet(gantryPts, 0.8));
  box(sub, 2.6, 1.1, 3.6, -6, 0.63, 12, mat.wall); // the control house
  // the 345 kV line arrives from the north-west
  const pylons = [v(SUB.x - 14, 0, SUB.z - 17), v(SUB.x - 30, 0, SUB.z - 22), v(SUB.x - 47, 0, SUB.z - 27)];
  const arms = (p) => [p.clone().add(v(0, 5.2, -1.7)), p.clone().add(v(0, 5.2, 1.7)), p.clone().add(v(0, 6.6, 0))];
  const towerPts = [];
  for (const p of pylons) {
    const top = p.clone().add(v(0, 6.6, 0));
    for (const [dx, dz] of [[-0.6, -0.8], [0.6, -0.8], [-0.6, 0.8], [0.6, 0.8]]) towerPts.push(p.clone().add(v(dx, 0, dz)), top);
    towerPts.push(p.clone().add(v(0, 5.2, -1.8)), p.clone().add(v(0, 5.2, 1.8)));
    towerPts.push(p.clone().add(v(0, 3.6, -1.0)), p.clone().add(v(0, 3.6, 1.0)));
  }
  outside.add(lineSet(towerPts, 0.8));
  const wires = [];
  const hang = (a, b, sag) => {
    const at = (t) => a.clone().lerp(b, t).add(v(0, -sag * 4 * t * (1 - t), 0));
    for (let i = 0; i < 10; i++) wires.push(at(i / 10), at((i + 1) / 10));
  };
  const first = [v(SUB.x - 5.5, 3.0, SUB.z - 12), v(SUB.x - 1.5, 3.0, SUB.z - 12), v(SUB.x - 3.5, 3.0, SUB.z - 12)];
  arms(pylons[0]).forEach((a, i) => hang(first[i], a, 0.6));
  for (let n = 0; n < pylons.length - 1; n++) arms(pylons[n]).forEach((a, i) => hang(a, arms(pylons[n + 1])[i], 0.9));
  outside.add(lineSet(wires, 0.55));

  // the gas plant, east of the northern pair: ten turbines, each with an air intake and a stack
  const PLANT = { x: 93.5, z: -45.5 };
  const plant = new THREE.Group();
  plant.position.set(PLANT.x, 0, PLANT.z);
  outside.add(plant);
  box(plant, 11, 0.06, 36, 0, 0.03, 0, mat.pad, { shadow: false, edge: softEdge });
  for (let i = 0; i < 10; i++) {
    const z = -15.3 + i * 3.4;
    box(plant, 3.8, 1.0, 1.3, -0.6, 0.56, z, mat.wall);
    box(plant, 1.6, 1.5, 1.9, -3.2, 0.81, z, mat.steel, { edge: softEdge });
    cyl(plant, 0.45, 3.2, 2.6, 1.66, z, mat.stack, { top: 0.36, edges: true });
  }

  // a few trucks on the road, for scale
  const trucks = [];
  for (const [x, z] of [[66, 43.4], [61, 43.4], [40, -9], [84, -9]]) {
    const t = new THREE.Group();
    box(t, 1.3, 0.38, 0.26, 0.2, 0.3, 0, mat.wall, { edge: softEdge });
    box(t, 0.3, 0.3, 0.25, 1.05, 0.2, 0, mat.dark, { edges: false });
    t.position.set(x, 0, z);
    outside.add(t);
    trucks.push(t);
  }
  box(outside, 30, 0.05, 1.6, 57.3, 0.025, 43.4, mat.road, road);

  // ================= inside =================
  const inside = new THREE.Group();
  inside.visible = false;
  group.add(inside);
  const tiles = floorTexture();
  tiles.repeat.set(30, 40);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 80), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.42, metalness: 0.35 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -22);
  floor.receiveShadow = true;
  inside.add(floor);
  // racks either side of the aisle, in four groups so their lights do not all blink together
  const RACK = { w: 1.5, h: 5.0, d: 2.4 };
  const PER_ROW = 18;
  const AISLE = 3.6;
  const rackSide = solid(0x23282e, { roughness: 0.7, metalness: 0.2 });
  const fronts = [0, 1, 2, 3].map((n) => {
    const [map, emissiveMap] = rackTextures(40 + n);
    return new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.6, metalness: 0.2 });
  });
  const rackGeo = new THREE.BoxGeometry(RACK.d, RACK.h, RACK.w);
  const rackSets = [];
  for (const side of [-1, 1]) {
    fronts.forEach((front, n) => {
      // the lit face looks into the aisle
      const mats = [rackSide, rackSide, rackSide, rackSide, rackSide, rackSide];
      mats[side < 0 ? 0 : 1] = front;
      const count = Math.ceil((PER_ROW - n) / 4);
      const set = new THREE.InstancedMesh(rackGeo, mats, count);
      for (let i = 0; i < count; i++) set.setMatrixAt(i, m4.makeTranslation(side * (AISLE / 2 + RACK.d / 2), RACK.h / 2, 4 - (n + i * 4) * (RACK.w + 0.06)));
      set.castShadow = set.receiveShadow = true;
      set.raycast = () => {};
      inside.add(set);
      rackSets.push(set);
    });
  }
  const rowLen = PER_ROW * (RACK.w + 0.06);
  // overhead: two coolant pipes and a cable tray down the aisle, with a drop to every rack
  for (const [x, hex] of [[-0.75, 0x4f86bb], [0.75, 0xc0553c]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, rowLen + 4, 14), solid(hex, { roughness: 0.4, metalness: 0.4 }));
    p.rotation.x = Math.PI / 2;
    p.position.set(x, RACK.h + 1.5, 4 - rowLen / 2);
    inside.add(p);
  }
  box(inside, 0.9, 0.08, rowLen + 4, 0, RACK.h + 2.0, 4 - rowLen / 2, mat.dark, { edge: paleEdge, shadow: false });
  for (let i = 0; i < PER_ROW; i += 2) {
    const z = 4 - i * (RACK.w + 0.06);
    box(inside, AISLE + 1.2, 0.07, 0.07, 0, RACK.h + 1.5, z, mat.trim, { edges: false, shadow: false });
  }
  // the tops of the rows, closed over, and the far wall
  for (const side of [-1, 1]) box(inside, RACK.d + 0.1, 0.1, rowLen + 0.2, side * (AISLE / 2 + RACK.d / 2), RACK.h + 0.05, 4 - rowLen / 2 + RACK.w / 2, mat.dark, { edge: paleEdge, shadow: false });
  box(inside, 26, 9, 0.3, 0, 4.5, 4 - rowLen - 3.2, mat.dark, { edge: paleEdge, shadow: false });
  const door = box(inside, 1.5, 3.4, 0.08, 0, 1.7, 4 - rowLen - 3.0, solid(0x9fb4c2, { emissive: 0x9fb4c2, emissiveIntensity: 0.3 }), { edges: false, shadow: false });
  // a person, for scale
  const person = new THREE.Group();
  for (const dx of [-0.16, 0.16]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.5, 10), mat.figure);
    leg.position.set(dx, 0.75, 0);
    person.add(leg);
  }
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.78, 4, 12), mat.figure);
  body.position.y = 2.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat.figure);
  head.position.y = 3.02;
  person.add(body, head);
  person.position.set(0.95, 0, -7);
  inside.add(person);

  // ================= what the two steps show =================
  const view = { mode: 'site', u: 0, tokens: 0, flash: 0 };
  const readout = { phase: 'site' };

  function setSite(u) {
    view.mode = 'site';
    view.u = u;
    const out = u < T.swap;
    outside.visible = out;
    inside.visible = !out;
    const lift = easeInOutCubic(span(u, T.lift, T.lift + 0.1));
    openRoof.position.y = lift * 30;
    openRoof.visible = lift < 0.97;
    view.power = span(u, T.lit, T.lit + 0.12);
    readout.phase = u < T.near ? 'site' : u < T.lift ? 'hall' : u < T.swap ? 'rows' : 'aisle';
  }

  function setTokens(u, count) {
    view.mode = 'tokens';
    view.u = u;
    outside.visible = false;
    inside.visible = true;
    view.power = 1;
    if (count !== view.tokens) {
      if (count > view.tokens) view.flash = 1; // a new token: the hall answers
      view.tokens = count;
    }
    readout.phase = 'tokens';
  }

  /** How much of the scene shows: it dips out as the camera goes through the roof. */
  const dip = (mode, u) => (mode === 'site' ? 1 - smoothstep(T.swap - 0.055, T.swap - 0.005, u) * (1 - smoothstep(T.swap + 0.005, T.swap + 0.06, u)) : 1);
  /** How dark it is: daylight outside, lights off in the hall. */
  const night = (mode, u) => (mode === 'site' ? smoothstep(T.dive, T.swap, u) : 1);

  // ---------- where the camera stands ----------
  const W = (x, y, z) => v((x - BASE.x) * S, y * S, (z - BASE.z) * S); // campus units to the stage
  const B = W(OB[0] + 3, 2, OB[1] + 5); // the building with the open hall
  const H = W(OH.x, 1.5, OH.z); // the open hall
  const VIEW = {
    wide: { tx: 0, ty: 0.2, tz: 0, yaw: 0.46, pitch: 0.56, dist: 86, side: 0.036 },
    wide2: { tx: 0, ty: 0.2, tz: 0, yaw: 0.6, pitch: 0.56, dist: 83, side: 0.036 },
    near: { tx: B.x, ty: B.y, tz: B.z, yaw: 0.52, pitch: 0.52, dist: 21, side: 0.03 },
    open: { tx: H.x, ty: H.y, tz: H.z, yaw: 0.46, pitch: 0.7, dist: 10.5, side: 0.03 },
    dive: { tx: H.x, ty: H.y, tz: H.z, yaw: 0.4, pitch: 1.05, dist: 3.4, side: 0.02 },
    // inside, the camera stands in the mouth of the aisle with a wider lens
    aisle: { tx: 0, ty: 2.7, tz: -12, yaw: 0, pitch: 0.03, dist: 24, side: 0.012, fov: 44 },
    aisle2: { tx: 0, ty: 2.7, tz: -12, yaw: 0, pitch: 0.03, dist: 20.5, side: 0.012, fov: 44 },
    aisle3: { tx: 0, ty: 2.8, tz: -12, yaw: 0, pitch: 0.025, dist: 16.5, side: 0.012, fov: 44 },
  };
  const KEYS = {
    site: [
      [0, 'wide'],
      [0.17, 'wide2'],
      [0.34, 'near'],
      [0.44, 'near'],
      [0.56, 'open'],
      [T.swap, 'dive'],
      [T.swap + 0.0001, 'aisle'],
      [1, 'aisle2'],
    ],
    tokens: [
      [0, 'aisle2'],
      [1, 'aisle3'],
    ],
  };
  function pose(mode, u, out, narrow = false) {
    const keys = KEYS[mode];
    let i = 0;
    while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
    const a = VIEW[keys[i][1]];
    const b = VIEW[keys[i + 1][1]];
    const t = span(u, keys[i][0], keys[i + 1][0]);
    const inAisle = keys[i][1].startsWith('aisle');
    const k = inAisle ? t : easeInOutCubic(t);
    for (const key of ['tx', 'ty', 'tz', 'yaw', 'pitch', 'dist']) out[key] = lerp(a[key], b[key], k);
    if (!narrow) {
      const shift = lerp(a.side, b.side, k) * out.dist;
      out.tx -= Math.cos(out.yaw) * shift;
      out.tz += Math.sin(out.yaw) * shift;
    } else if (inAisle) out.ty -= 0.9; // the text covers the lower half of a narrow screen
    out.fov = lerp(a.fov || 20, b.fov || 20, k);
    return out;
  }

  // ---------- labels ----------
  const TAGS = [
    { id: 'halls', text: 'Eight buildings, four data halls each', at: W(BUILDINGS[3][0], 2.2, BUILDINGS[3][1] - 17), dir: 'n', from: 0.03, to: T.near },
    { id: 'sub', text: 'Substation: power from the Texas grid', at: W(SUB.x - 3.5, 3.4, SUB.z - 12), dir: 'n', from: 0.05, to: T.near },
    { id: 'power', text: 'Gas turbines, as backup', at: W(PLANT.x, 3.6, PLANT.z - 15.3), dir: 'n', from: 0.07, to: T.near },
    { id: 'hub', text: 'Utility block and backup generators', at: W(OB[0], HUB.h + 0.5, OB[1]), dir: 'n', from: 0.3, to: T.lift + 0.02 },
    { id: 'chillers', text: 'Chillers', at: W(OH.x + HALL.w / 2 + 3.6, 0.6, OH.z + 2), dir: 'e', from: 0.3, to: T.dive },
    { id: 'rows', text: 'About 500 racks to a hall', at: W(OH.x - 1, 0.6, OH.z - 2), dir: 'n', from: T.lift + 0.08, to: T.dive + 0.02 },
    { id: 'rack', text: 'One rack: 72 GPUs', at: v(AISLE / 2, 3.4, -1.1), dir: 'e', from: T.lit + 0.06, to: 1.01 },
    { id: 'person', text: 'A person, for scale', at: v(0.95, 3.5, -7), dir: 'n', from: T.lit + 0.1, to: 1.01 },
  ];

  setSite(0);

  return {
    group,
    groundY: -0.9 * S - 0.005,
    set: (mode, u, count = 0) => (mode === 'tokens' ? setTokens(u, count) : setSite(u)),
    pose,
    dip,
    night,
    readout,
    tagsAt: (mode, u) => (mode === 'site' ? TAGS.filter((t) => u >= t.from && u < t.to) : []),
    update(time, dt) {
      // the lights on the racks: a slow shimmer, and a flare each time a token is written
      view.flash = Math.max(0, view.flash - dt * 2.2);
      fronts.forEach((m, n) => {
        const shimmer = 0.75 + 0.25 * Math.sin(time * (2.1 + n * 0.37) + n * 1.9);
        m.emissiveIntensity = (view.power || 0) * (1.5 * shimmer + view.flash * 2.4 * clamp(1.2 - n * 0.2));
      });
      door.material.emissiveIntensity = 0.16 + 0.14 * (view.power || 0);
    },
  };
}
