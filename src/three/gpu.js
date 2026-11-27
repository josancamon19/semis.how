import * as THREE from 'three';
import { C, solid, inkLine, addEdges, canvasTexture, makeCanvas, FONT_DISPLAY } from './palette.js';
import { drawFloorplan, blockAt } from './floorplan.js';
import { easeOutCubic, span, damp, rng } from '../lib/util.js';

// The package is modelled in millimetres and scaled down. Widths are close to life;
// thicknesses are exaggerated so the layers can be seen.
export const MM = 0.05;
const DIE = { w: 27, d: 31, h: 0.9 };
const HBM = { w: 11.5, d: 9.5, h: 0.9 };
const SUB = { w: 84, d: 84, h: 2.0 };
const INT = { w: 59, d: 56, h: 0.7 };
const RING = { w: 84, d: 84, iw: 70, id: 67, h: 2.6 };
const LID = { w: 82, d: 82, h: 0.9 };
const HBM_X = [-20.55, -6.85, 6.85, 20.55];
const HBM_Z = 21.15;
const HBM_LAYERS = 12;
const HBM_GAP = 1.5;
const OPEN_STACK = 7; // the stack nearest the default camera
// How far each layer lifts when the package is taken apart (mm).
const EX = { bga: -13, c4: 9, base: 20, micro: 31, chip: 42, ring: 57, lid: 92 };

const V3 = THREE.Vector3;
const _w = new V3();
const _p = {};

function roundedRect(w, d, r, target = new THREE.Shape()) {
  const x = -w / 2;
  const y = -d / 2;
  target.moveTo(x + r, y);
  target.lineTo(x + w - r, y);
  target.quadraticCurveTo(x + w, y, x + w, y + r);
  target.lineTo(x + w, y + d - r);
  target.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  target.lineTo(x + r, y + d);
  target.quadraticCurveTo(x, y + d, x, y + d - r);
  target.lineTo(x, y + r);
  target.quadraticCurveTo(x, y, x + r, y);
  return target;
}

function dotGrid({ w, d, pitch, r, mat }) {
  const nx = Math.max(1, Math.floor(w / pitch));
  const nz = Math.max(1, Math.floor(d / pitch));
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), mat, nx * nz);
  const m = new THREE.Matrix4();
  let i = 0;
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      m.makeTranslation((ix - (nx - 1) / 2) * pitch, 0, (iz - (nz - 1) / 2) * pitch);
      mesh.setMatrixAt(i++, m);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.raycast = () => {};
  return mesh;
}

function collider(w, h, d) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
  m.userData.collider = true;
  return m;
}

const corners = (w, d, y) => [
  new V3(w / 2, y, d / 2),
  new V3(w / 2, y, -d / 2),
  new V3(-w / 2, y, d / 2),
  new V3(-w / 2, y, -d / 2),
];

// ---------- textures ----------

function lidTexture() {
  const S = 1024;
  const [cv, ctx] = makeCanvas(S, S);
  ctx.fillStyle = '#d6dadb';
  ctx.fillRect(0, 0, S, S);
  const rand = rng(5);
  for (let i = 0; i < 2600; i++) {
    const x = rand() * S;
    const y = rand() * S;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(80,92,98,0.10)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 80 + rand() * 300, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#8b9397';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 250px ${FONT_DISPLAY}`;
  ctx.fillText('B300', S / 2, 440);
  ctx.font = `600 60px ${FONT_DISPLAY}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '5px';
  ctx.fillText('2 DIES  8 HBM  COWOS', S / 2, 596);
  ctx.fillText('TW 2648 A1', S / 2, 672);
  ctx.beginPath();
  ctx.moveTo(64, 960);
  ctx.lineTo(128, 960);
  ctx.lineTo(64, 896);
  ctx.closePath();
  ctx.fill();
  return canvasTexture(cv);
}

function substrateTexture() {
  const S = 1024;
  const [cv, ctx] = makeCanvas(S, S);
  ctx.fillStyle = '#1f6a54';
  ctx.fillRect(0, 0, S, S);
  const px = (mm) => (mm / SUB.w + 0.5) * S;
  const rand = rng(9);
  ctx.strokeStyle = 'rgba(140,208,180,0.38)';
  ctx.lineWidth = 1.5;
  const hw = INT.w / 2;
  const hd = INT.d / 2;
  for (let i = 0; i < 440; i++) {
    const side = i % 4;
    const u = rand() * 2 - 1;
    let x0;
    let z0;
    let x1;
    let z1;
    if (side === 0) [x0, z0, x1, z1] = [u * hw, -hd, u * 40, -40];
    else if (side === 1) [x0, z0, x1, z1] = [u * hw, hd, u * 40, 40];
    else if (side === 2) [x0, z0, x1, z1] = [-hw, u * hd, -40, u * 40];
    else [x0, z0, x1, z1] = [hw, u * hd, 40, u * 40];
    const k = 0.35 + rand() * 0.3;
    ctx.beginPath();
    ctx.moveTo(px(x0), px(z0));
    if (side < 2) ctx.lineTo(px(x0), px(z0 + (z1 - z0) * k));
    else ctx.lineTo(px(x0 + (x1 - x0) * k), px(z0));
    ctx.lineTo(px(x1), px(z1));
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(218,184,98,0.6)';
  for (let x = -hw + 1; x <= hw - 1; x += 1.6) {
    for (let z = -hd + 1; z <= hd - 1; z += 1.6) ctx.fillRect(px(x) - 1.5, px(z) - 1.5, 3, 3);
  }
  ctx.fillStyle = '#d6b25c';
  for (const [x, z] of [
    [-39, -39],
    [39, -39],
    [-39, 39],
  ]) {
    ctx.fillRect(px(x) - 9, px(z) - 9, 18, 18);
  }
  return canvasTexture(cv);
}

function buildupTexture() {
  // Edge-on view of the board: solder mask, then copper and insulating film in turn
  // around a glass-cloth core.
  const [cv, ctx] = makeCanvas(64, 128);
  const film = '#d9cba2';
  const cu = '#c47a3c';
  const bands = [
    ['#1f6a54', 10],
    [cu, 5],
    [film, 9],
    [cu, 5],
    [film, 9],
    [cu, 5],
    ['#8c7d58', 42],
    [cu, 5],
    [film, 9],
    [cu, 5],
    [film, 9],
    [cu, 5],
    ['#1f6a54', 10],
  ];
  let y = 0;
  for (const [color, h] of bands) {
    ctx.fillStyle = color;
    ctx.fillRect(0, y, 64, h);
    y += h;
  }
  return canvasTexture(cv);
}

function interposerTexture(chips) {
  const S = 1024;
  const [cv, ctx] = makeCanvas(S, S);
  ctx.fillStyle = '#7b8898';
  ctx.fillRect(0, 0, S, S);
  const X = (mm) => (mm / INT.w + 0.5) * S;
  const Z = (mm) => (mm / INT.d + 0.5) * S;
  // memory buses: each stack to the die edge beside it
  ctx.strokeStyle = 'rgba(232,238,246,0.8)';
  ctx.lineWidth = 1.3;
  for (const c of chips) {
    if (c.kind !== 'hbm') continue;
    const s = Math.sign(c.z);
    const zh = c.z - (s * HBM.d) / 2;
    const zd = (s * DIE.d) / 2;
    for (let i = 0; i <= 16; i++) {
      const x = c.x - HBM.w / 2 + 1 + (i * (HBM.w - 2)) / 16;
      ctx.beginPath();
      ctx.moveTo(X(x), Z(zh + s * 1.5));
      ctx.lineTo(X(x), Z(zd - s * 1.5));
      ctx.stroke();
    }
  }
  // the die-to-die link across the seam
  for (let z = -DIE.d / 2 + 1; z <= DIE.d / 2 - 1; z += 0.42) {
    ctx.beginPath();
    ctx.moveTo(X(-2.4), Z(z));
    ctx.lineTo(X(2.4), Z(z));
    ctx.stroke();
  }
  for (const c of chips) {
    const w = c.kind === 'die' ? DIE.w : HBM.w;
    const d = c.kind === 'die' ? DIE.d : HBM.d;
    ctx.fillStyle = 'rgba(38,46,58,0.4)';
    ctx.fillRect(X(c.x - w / 2), Z(c.z - d / 2), (w / INT.w) * S, (d / INT.d) * S);
    ctx.fillStyle = 'rgba(232,238,246,0.6)';
    for (let x = c.x - w / 2 + 0.7; x < c.x + w / 2; x += 1) {
      for (let z = c.z - d / 2 + 0.7; z < c.z + d / 2; z += 1) ctx.fillRect(X(x) - 1, Z(z) - 1, 2.2, 2.2);
    }
  }
  return canvasTexture(cv);
}

function hbmSideTexture() {
  const [cv, ctx] = makeCanvas(64, 130);
  const lh = 110 / HBM_LAYERS;
  for (let k = 0; k < HBM_LAYERS; k++) {
    ctx.fillStyle = k % 2 ? '#30353d' : '#3c434c';
    ctx.fillRect(0, k * lh, 64, lh);
    ctx.fillStyle = '#8f99a5';
    ctx.fillRect(0, k * lh, 64, 1.6);
  }
  ctx.fillStyle = '#5c6470';
  ctx.fillRect(0, 110, 64, 20);
  return canvasTexture(cv);
}

function hbmTopTexture() {
  const [cv, ctx] = makeCanvas(368, 304);
  ctx.fillStyle = '#30353d';
  ctx.fillRect(0, 0, 368, 304);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 92px ${FONT_DISPLAY}`;
  ctx.fillText('HBM', 184, 128);
  ctx.font = `600 50px ${FONT_DISPLAY}`;
  ctx.fillText('36 GB', 184, 206);
  return canvasTexture(cv);
}

// ---------- the model ----------

export function createGPU() {
  const group = new THREE.Group();
  const model = new THREE.Group();
  model.scale.setScalar(MM);
  group.add(model);

  const edge = inkLine(0.5);
  const units = [];
  const pickables = [];
  const types = {};
  const state = { explode: 0, assembly: 1, slide: 0, hbmOpen: 0, lift: 0, liftFrom: 99 };

  const type = (id) => (types[id] ||= { id, mats: [], anchors: [], glow: 0, target: 0 });

  function unit(typeId, obj, o = {}) {
    model.add(obj);
    const u = { type: typeId, obj, baseY: obj.position.y, baseZ: obj.position.z, explodeY: 0, a0: -1, a1: 0, flyY: 0, slide: 0, ...o };
    units.push(u);
    return u;
  }

  function reg(typeId, mesh, { pick = true, mats = true } = {}) {
    mesh.userData.type = typeId;
    if (pick) pickables.push(mesh);
    if (!mesh.userData.collider) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    if (mats) {
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) if (!type(typeId).mats.includes(m)) type(typeId).mats.push(m);
    }
    return mesh;
  }

  const chips = [
    { kind: 'die', side: 'L', x: -13.75, z: 0 },
    { kind: 'die', side: 'R', x: 13.75, z: 0 },
    ...Array.from({ length: 8 }, (_, k) => ({ kind: 'hbm', k, x: HBM_X[k % 4], z: k < 4 ? -HBM_Z : HBM_Z })),
  ];

  // ----- the board (S) -----
  const subG = new THREE.Group();
  const subTop = solid(0xffffff, { map: substrateTexture(), roughness: 0.62 });
  const subSide = solid(0xffffff, { map: buildupTexture(), roughness: 0.8 });
  const subBottom = solid(C.mask);
  const sub = new THREE.Mesh(new THREE.BoxGeometry(SUB.w, SUB.h, SUB.d), [subSide, subSide, subTop, subBottom, subSide, subSide]);
  sub.position.y = SUB.h / 2;
  addEdges(sub, edge);
  reg('substrate', sub);
  subG.add(sub);

  const capSpots = [];
  for (let x = -30; x <= 30; x += 3) capSpots.push([x, -30.8, 0], [x, 30.8, 0]);
  for (let z = -26; z <= 26; z += 3.25) capSpots.push([-32.4, z, 1], [32.4, z, 1]);
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 0.85, 0.9), solid(C.cap, { roughness: 0.5 }), capSpots.length);
  {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new V3(1, 1, 1);
    capSpots.forEach(([x, z, turn], i) => {
      q.setFromAxisAngle(new V3(0, 1, 0), turn ? Math.PI / 2 : 0);
      m.compose(new V3(x, SUB.h + 0.42, z), q, one);
      caps.setMatrixAt(i, m);
    });
    caps.raycast = () => {};
  }
  reg('substrate', caps, { pick: false });
  subG.add(caps);
  unit('substrate', subG, { order: 1, a0: 0.58, a1: 0.78, flyY: -34 });
  type('substrate').anchors.push({ obj: subG, pts: corners(SUB.w, SUB.d, SUB.h / 2) });

  // ----- solder balls underneath -----
  const bgaG = new THREE.Group();
  const bgaMat = solid(C.solder, { metalness: 0.65, roughness: 0.32 });
  const bga = dotGrid({ w: 80, d: 80, pitch: 2, r: 0.52, mat: bgaMat });
  bga.position.y = -0.52;
  reg('bga', bga, { pick: false });
  const bgaHit = collider(80, 1.2, 80);
  bgaHit.position.y = -0.52;
  reg('bga', bgaHit, { mats: false });
  bgaG.add(bga, bgaHit);
  unit('bga', bgaG, { order: 0, explodeY: EX.bga, a0: 0.86, a1: 0.97, flyY: -16 });
  type('bga').anchors.push({ obj: bgaG, pts: corners(80, 80, -0.5) });

  // ----- joints: C4 bumps under the silicon base, micro-bumps under each chip -----
  const jointMat = solid(C.solder, { metalness: 0.65, roughness: 0.32 });
  const c4G = new THREE.Group();
  c4G.position.y = SUB.h;
  const c4 = dotGrid({ w: INT.w - 2, d: INT.d - 2, pitch: 1.6, r: 0.26, mat: jointMat });
  c4.position.y = 0.25;
  reg('joints', c4, { pick: false });
  const c4Hit = collider(INT.w, 0.7, INT.d);
  c4Hit.position.y = 0.25;
  reg('joints', c4Hit, { mats: false });
  c4G.add(c4, c4Hit);
  unit('joints', c4G, { order: 2, explodeY: EX.c4 });

  // ----- the silicon base (W) -----
  const intG = new THREE.Group();
  intG.position.y = SUB.h + 0.5;
  const intTop = solid(0xffffff, { map: interposerTexture(chips), roughness: 0.42, metalness: 0.15 });
  const intSide = solid(C.interposer, { roughness: 0.45 });
  const intr = new THREE.Mesh(new THREE.BoxGeometry(INT.w, INT.h, INT.d), [intSide, intSide, intTop, intSide, intSide, intSide]);
  intr.position.y = INT.h / 2;
  addEdges(intr, edge);
  reg('interposer', intr);
  intG.add(intr);
  unit('interposer', intG, { order: 3, explodeY: EX.base });
  type('interposer').anchors.push({ obj: intG, pts: corners(INT.w, INT.d, INT.h / 2) });

  const chipY = SUB.h + 0.5 + INT.h + 0.3; // top of the micro-bumps
  const microY = SUB.h + 0.5 + INT.h;

  function microbumps(c, w, d, a0, a1) {
    const g = new THREE.Group();
    g.position.set(c.x, microY, c.z);
    const mb = dotGrid({ w: w - 1, d: d - 1, pitch: 1, r: 0.15, mat: jointMat });
    mb.position.y = 0.15;
    reg('joints', mb, { pick: false });
    const hit = collider(w, 0.5, d);
    hit.position.y = 0.15;
    reg('joints', hit, { mats: false });
    g.add(mb, hit);
    unit('joints', g, { order: 4, explodeY: EX.micro, a0, a1, flyY: 30, micro: true });
    return g;
  }

  // ----- two GPU dies (C) -----
  const dieSide = solid(C.siliconDark, { roughness: 0.35, metalness: 0.3 });
  const dies = [];
  chips
    .filter((c) => c.kind === 'die')
    .forEach((c, i) => {
      const g = new THREE.Group();
      g.position.set(c.x, chipY, c.z);
      const top = solid(0xffffff, { map: canvasTexture(drawFloorplan(c.side)), roughness: 0.5, metalness: 0.1 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(DIE.w, DIE.h, DIE.d), [dieSide, dieSide, top, dieSide, dieSide, dieSide]);
      mesh.position.y = DIE.h / 2;
      mesh.userData.side = c.side;
      addEdges(mesh, edge);
      reg('dies', mesh);
      g.add(mesh);

      const mk = (opacity) => {
        const plane = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.MeshBasicMaterial({ color: C.yellow, transparent: true, opacity, depthWrite: false })
        );
        plane.rotation.x = -Math.PI / 2;
        plane.position.y = DIE.h + 0.04;
        plane.visible = false;
        plane.raycast = () => {};
        const outline = new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints([new V3(-0.5, -0.5, 0), new V3(0.5, -0.5, 0), new V3(0.5, 0.5, 0), new V3(-0.5, 0.5, 0)]),
          new THREE.LineBasicMaterial({ color: C.ink })
        );
        outline.raycast = () => {};
        plane.add(outline);
        g.add(plane);
        return plane;
      };
      const a0 = 0.05 + i * 0.09;
      unit('dies', g, { order: 5, explodeY: EX.chip, a0, a1: a0 + 0.17, flyY: 30 });
      microbumps(c, DIE.w, DIE.d, a0, a0 + 0.17);
      dies.push({ side: c.side, group: g, mesh, hover: mk(0.5), selected: mk(0.28) });
    });
  type('dies').anchors.push({ obj: dies[1].group, pts: corners(DIE.w, DIE.d, DIE.h / 2) });
  for (const u of units) if (u.micro) type('joints').anchors.push({ obj: u.obj, pts: corners(DIE.w, DIE.d, 0.15) });

  // ----- eight HBM stacks -----
  const hbmSide = solid(0xffffff, { map: hbmSideTexture(), roughness: 0.55 });
  const hbmTop = solid(0xffffff, { map: hbmTopTexture(), roughness: 0.5 });
  const hbmMats = [hbmSide, hbmSide, hbmTop, hbmSide, hbmSide, hbmSide];
  const stacks = [];
  chips
    .filter((c) => c.kind === 'hbm')
    .forEach((c) => {
      const g = new THREE.Group();
      g.position.set(c.x, chipY, c.z);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(HBM.w, HBM.h, HBM.d), hbmMats);
      mesh.position.y = HBM.h / 2;
      mesh.userData.stack = c.k;
      addEdges(mesh, edge);
      reg('hbm', mesh);
      g.add(mesh);
      const a0 = 0.3 + c.k * 0.03;
      unit('hbm', g, { order: 5, explodeY: EX.chip, a0, a1: a0 + 0.13, flyY: 30 });
      microbumps(c, HBM.w, HBM.d, a0, a0 + 0.13);
      stacks.push({ group: g, mesh });
    });
  for (const k of [3, 7]) type('hbm').anchors.push({ obj: stacks[k].group, pts: corners(HBM.w, HBM.d, HBM.h / 2) });

  // One stack can be pulled apart into its layers.
  const open = new THREE.Group();
  open.visible = false;
  const layers = [];
  {
    const baseMat = solid(0x5c6470, { roughness: 0.5 });
    const dramA = solid(0x353b44, { roughness: 0.5 });
    const dramB = solid(0x424954, { roughness: 0.5 });
    type('hbm').mats.push(baseMat, dramA, dramB);
    const baseH = 0.12;
    const lh = (HBM.h - baseH) / HBM_LAYERS;
    const base = new THREE.Mesh(new THREE.BoxGeometry(HBM.w, baseH, HBM.d), baseMat);
    base.position.y = baseH / 2;
    addEdges(base, edge);
    base.userData.type = 'hbm';
    base.castShadow = base.receiveShadow = true;
    open.add(base);
    layers.push({ mesh: base, y: baseH / 2, k: 0 });
    for (let k = 0; k < HBM_LAYERS; k++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(HBM.w, lh * 0.9, HBM.d), k % 2 ? dramA : dramB);
      const y = baseH + lh * (k + 0.5);
      m.position.y = y;
      addEdges(m, edge);
      m.castShadow = m.receiveShadow = true;
      open.add(m);
      layers.push({ mesh: m, y, k: k + 1 });
    }
    const pegs = [];
    for (let ix = 0; ix < 8; ix++) for (let iz = 0; iz < 2; iz++) pegs.push([(ix - 3.5) * 1.1, (iz - 0.5) * 2.2]);
    const tsv = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.2, 1, 8), solid(C.copper, { metalness: 0.6, roughness: 0.4 }), pegs.length);
    const m4 = new THREE.Matrix4();
    pegs.forEach(([x, z], i) => tsv.setMatrixAt(i, m4.makeTranslation(x, 0, z)));
    tsv.raycast = () => {};
    open.add(tsv);
    open.userData.tsv = tsv;
    stacks[OPEN_STACK].group.add(open);
  }

  // ----- stiffener ring and lid -----
  const ringG = new THREE.Group();
  ringG.position.y = SUB.h;
  {
    const shape = roundedRect(RING.w, RING.d, 2.5);
    shape.holes.push(roundedRect(RING.iw, RING.id, 1.5, new THREE.Path()));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: RING.h, bevelEnabled: false, curveSegments: 5 });
    geo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(geo, solid(C.brass, { metalness: 0.7, roughness: 0.4 }));
    addEdges(ring, edge);
    reg('lid', ring);
    ringG.add(ring);
  }
  unit('lid', ringG, { order: 6, explodeY: EX.ring, a0: 0.78, a1: 0.88, flyY: 30, slide: 1 });

  const lidG = new THREE.Group();
  lidG.position.y = SUB.h + RING.h;
  {
    const geo = new THREE.ExtrudeGeometry(roundedRect(LID.w, LID.d, 3), {
      depth: LID.h,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.14,
      bevelSegments: 2,
      curveSegments: 6,
    });
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / LID.w + 0.5, pos.getY(i) / LID.d + 0.5);
    geo.rotateX(-Math.PI / 2);
    const cap = solid(0xffffff, { map: lidTexture(), metalness: 0.55, roughness: 0.42 });
    const side = solid(C.nickel, { metalness: 0.55, roughness: 0.42 });
    const lid = new THREE.Mesh(geo, [cap, side]);
    addEdges(lid, edge);
    reg('lid', lid);
    lidG.add(lid);
  }
  unit('lid', lidG, { order: 7, explodeY: EX.lid, a0: 0.85, a1: 0.95, flyY: 36, slide: 1 });
  type('lid').anchors.push({ obj: lidG, pts: corners(LID.w, LID.d, LID.h / 2) });

  // Where the camera should look for each part, in assembled millimetres plus its exploded lift.
  const FOCUS = {
    lid: [0, SUB.h + RING.h + 0.4, 0, EX.lid],
    dies: [0, chipY + 0.45, 0, EX.chip],
    hbm: [HBM_X[3], chipY + 0.45, HBM_Z, EX.chip],
    joints: [0, microY + 0.15, 0, EX.micro],
    interposer: [0, SUB.h + 0.85, 0, EX.base],
    substrate: [0, 1, 0, 0],
    bga: [0, -0.5, 0, EX.bga],
  };

  // The layers do not come apart as one. The lid leads and each layer beneath it follows
  // a little later, so the package opens from the top down; all arrive together.
  const LEAD = 0.26;
  const TOP = 7; // the lid's place in the stack
  const apart = (e, order = 0) => {
    const t = span(e, ((TOP - order) / TOP) * LEAD, ((TOP - order) / TOP) * LEAD + 1 - LEAD);
    return t * t * (3 - 2 * t);
  };

  function layout() {
    const { explode: e, assembly: a, slide, lift, liftFrom } = state;
    for (const u of units) {
      const k = u.a0 < 0 ? 1 : easeOutCubic(span(a, u.a0, u.a1));
      u.obj.visible = u.a0 < 0 || a > u.a0;
      // layers above the one being looked at move up out of the way
      const clear = u.order > liftFrom ? lift * 46 : 0;
      u.obj.position.y = u.baseY + u.explodeY * apart(e, u.order) + u.flyY * (1 - k) + clear;
      u.obj.position.z = u.baseZ - u.slide * slide * 260;
    }
  }

  function setHbmOpen(v) {
    state.hbmOpen = v;
    const on = v > 0.001;
    stacks[OPEN_STACK].mesh.visible = !on;
    open.visible = on;
    if (!on) return;
    for (const l of layers) l.mesh.position.y = l.y + l.k * HBM_GAP * v;
    const top = HBM.h + HBM_LAYERS * HBM_GAP * v;
    const tsv = open.userData.tsv;
    tsv.scale.y = top;
    tsv.position.y = top / 2;
    tsv.visible = v > 0.05;
  }

  function placeBlock(plane, block) {
    if (!block) {
      plane.visible = false;
      return;
    }
    const r = block.r;
    plane.position.x = ((r[0] + r[2]) / 2 - 0.5) * DIE.w;
    plane.position.z = ((r[1] + r[3]) / 2 - 0.5) * DIE.d;
    plane.scale.set((r[2] - r[0]) * DIE.w, (r[3] - r[1]) * DIE.d, 1);
    plane.visible = true;
  }

  layout();

  return {
    group,
    groundY: -1.1,
    state,
    layout,
    types,
    pickables,
    dieMeshes: dies.map((d) => d.mesh),
    openStackMesh: stacks[OPEN_STACK].mesh,
    setHbmOpen,

    set(partial) {
      Object.assign(state, partial);
      layout();
    },

    setHover(typeId) {
      for (const t of Object.values(types)) t.hoverOn = t.id === typeId;
    },
    setSelected(typeId) {
      for (const t of Object.values(types)) t.selectedOn = t.id === typeId;
    },

    /** Which floorplan block a ray hit on a die's top face. */
    blockFromHit(hit) {
      const side = hit.object.userData.side;
      if (!side || !hit.uv || !hit.face || hit.face.materialIndex !== 2) return null;
      const block = blockAt(side, hit.uv.x, 1 - hit.uv.y);
      return block ? { side, block } : null;
    },
    setBlockHover(side, block) {
      for (const d of dies) placeBlock(d.hover, d.side === side ? block : null);
    },
    setBlockSelected(side, block) {
      for (const d of dies) placeBlock(d.selected, d.side === side ? block : null);
    },
    /** World position of the centre of a floorplan block. */
    blockCenter(side, block, out = new V3()) {
      const d = dies.find((x) => x.side === side);
      const r = block.r;
      out.set(((r[0] + r[2]) / 2 - 0.5) * DIE.w, DIE.h, ((r[1] + r[3]) / 2 - 0.5) * DIE.d);
      return d.group.localToWorld(out);
    },

    /** The right-most point of a part on screen: where its callout attaches. */
    anchorOf(typeId, stage) {
      let best = null;
      for (const a of types[typeId].anchors) {
        if (!a.obj.visible) continue;
        for (const p of a.pts) {
          a.obj.localToWorld(_w.copy(p));
          stage.project(_w, _p);
          if (!best || _p.x > best.x) best = { x: _p.x, y: _p.y };
        }
      }
      return best;
    },

    focus(typeId, out = new V3()) {
      const f = FOCUS[typeId];
      return out.set(f[0], f[1] + f[3] * state.explode, f[2]).multiplyScalar(MM);
    },
    center(out = new V3()) {
      const e = state.explode;
      return out.set(0, (-0.5 + EX.bga * e + (SUB.h + RING.h + LID.h + EX.lid * e)) / 2, 0).multiplyScalar(MM);
    },

    update(time, dt) {
      for (const t of Object.values(types)) {
        t.target = t.hoverOn ? 0.5 : t.selectedOn ? 0.26 : 0;
        t.glow = damp(t.glow, t.target, 14, dt);
        for (const m of t.mats) m.emissiveIntensity = t.glow;
      }
    },
  };
}
