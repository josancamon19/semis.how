import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C, solid, inkLine, addEdges, canvasTexture, makeCanvas, FONT_DISPLAY } from './palette.js';
import { createTransistor, uShape } from './transistor.js';
import { drawFloorplan, drawFloorplanRegion, DIE_LAYOUT } from './floorplan.js';
import { clamp, lerp, span, smoothstep, easeInOutCubic, easeOutCubic, rng } from '../lib/util.js';

const V3 = THREE.Vector3;

// ---------------------------------------------------------------------------------
// What got printed, from the whole die down to one switch.
//
// The scene is one rectangle on the floor. It starts as a die. The picture on it zooms
// in, about 90,000 times, until the rectangle is a patch of the chip some 290 nanometres
// across: twenty transistors. There the pattern is shown flat, as the drawings it is
// printed from, then lifted apart, then built up layer by layer into the real thing.
//
// One unit is about 20 nanometres. Like the transistor it ends on, it is a diagram:
// the proportions are chosen to be readable, not measured from the chip.
// ---------------------------------------------------------------------------------
const W = 14.4; // the rectangle: the die at the start, the patch at the end
const D = W * (1612 / 1404); // the same shape as the die in floorplan.js
const TOP = 1.15; // height of its top face
const DIE_NM = 26e6; // the die is drawn 26 mm across
const UNIT_NM = 20;

// the pattern on the patch: fins run left to right, gates cross them
const GATE_PITCH = 3;
const FIN_PITCH = 2.8;
const GATES = [-4.5, -1.5, 1.5, 4.5];
const COLS = [-6, -3, 0, 3, 6]; // source and drain, between the gates
const ROWS = [-2, -1, 0, 1, 2];
const FIN_END = 6.9;
const TOI = { x: 1.5, z: 0 }; // the one transistor the story ends on
const isDrain = (x) => Math.abs((((x - 3) % 6) + 6) % 6) < 0.01; // every other column is wired up to the top layer
/** The stretches of top-layer wire along one row of fins. Alternate rows are mirrored. */
function topWires(k, x0, x1) {
  const out = [];
  const a = k % 2 === 0 ? -0.6 : -4.0;
  for (let m = Math.floor((x0 - a - 4.6) / 6); a + 6 * m < x1; m++) {
    const s = Math.max(x0, a + 6 * m);
    const e = Math.min(x1, a + 6 * m + 4.6);
    if (e - s > 0.8) out.push([s, e]);
  }
  return out;
}

// The five drawings, bottom to top. `base` is the height each layer starts from.
const LAYERS = [
  { id: 'fin', name: 'Fins', tag: 'Fins, cut from the wafer’s own silicon', base: TOP, height: 0.8 },
  { id: 'gate', name: 'Gates', tag: 'Gates, laid across the fins', base: TOP, height: 1.3 },
  { id: 'contact', name: 'Contacts', tag: 'Contacts, down to each part', base: 2.2, height: 1.05 },
  { id: 'm1', name: 'Wires', tag: 'Wires, in copper', base: 3.25, height: 0.35 },
  { id: 'm2', name: 'More wires', tag: 'More wires, crossing the first', base: 3.6, height: 0.7 },
];
const EPS = 0.03; // how thin a layer is while it is still a drawing
{
  let y = TOP + 0.01;
  LAYERS.forEach((L, i) => {
    L.flat = y; // lying on the patch, in drawing order
    y += EPS * L.height + 0.006;
    L.stack = TOP + 1.2 + 1.75 * i; // lifted apart
  });
}
// when each layer is built, as a fraction of the building
const BUILD = { fin: [0, 0.18], gate: [0.18, 0.38], sd: [0.38, 0.46], contact: [0.46, 0.64], m1: [0.64, 0.82], m2: [0.82, 1] };

// when each part of the step begins, as a fraction of its scroll
const T = { zoom0: 0.075, zoom1: 0.42, lift0: 0.51, lift1: 0.585, build0: 0.6, build1: 0.9 };

// (a little darker than the materials they stand for, which are metal and catch less light)
const COL = { oxide: '#dde6ea', fin: '#8fa3b5', gate: '#454d55', copper: '#b4672a', copper2: '#bd7030' };

// ---------- the pictures the zoom passes through ----------

/** The patch's own pattern, drawn flat over a wider area, so the patch sits in more of the same. */
function drawLayout(widthUnits, outline) {
  const cw = 1024;
  const ch = Math.round((cw * D) / W);
  const [cv, ctx] = makeCanvas(cw, ch);
  const ppu = cw / widthUnits;
  const depthUnits = ch / ppu;
  const X = (x) => (x + widthUnits / 2) * ppu;
  const Z = (z) => (z + depthUnits / 2) * ppu;
  const rect = (x0, z0, x1, z1) => {
    ctx.fillRect(X(x0), Z(z0), (x1 - x0) * ppu, (z1 - z0) * ppu);
    if (outline) ctx.strokeRect(X(x0), Z(z0), (x1 - x0) * ppu, (z1 - z0) * ppu);
  };
  ctx.fillStyle = COL.oxide;
  ctx.fillRect(0, 0, cw, ch);
  ctx.strokeStyle = 'rgba(20,23,26,0.5)';
  ctx.lineWidth = 1;
  const hx = widthUnits / 2;
  const k0 = Math.floor((-depthUnits / 2 - 3) / FIN_PITCH);
  const k1 = Math.ceil((depthUnits / 2 + 3) / FIN_PITCH);
  const j0 = Math.floor((-hx - 3) / GATE_PITCH);
  const j1 = Math.ceil((hx + 3) / GATE_PITCH);
  ctx.fillStyle = COL.fin;
  for (let k = k0; k <= k1; k++) rect(-hx, k * FIN_PITCH - 0.17, hx, k * FIN_PITCH + 0.17);
  ctx.fillStyle = COL.gate;
  for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) rect(1.5 + 3 * j - 0.5, k * FIN_PITCH - 1.3, 1.5 + 3 * j + 0.5, k * FIN_PITCH + 1.3);
  ctx.fillStyle = COL.copper;
  for (let k = k0; k <= k1; k++) {
    const z = k * FIN_PITCH;
    for (let j = j0; j <= j1; j++) {
      rect(3 * j - 0.35, z - 0.6, 3 * j + 0.35, z + 2.0);
      rect(1.5 + 3 * j - 0.35, z - 2.1, 1.5 + 3 * j + 0.35, z - 0.5);
    }
  }
  ctx.fillStyle = COL.copper2;
  for (let k = k0; k <= k1; k++) for (const [a, b] of topWires(k, -hx - 6, hx + 6)) rect(a, k * FIN_PITCH + 1.15, b, k * FIN_PITCH + 1.85);
  return cv;
}

/** Blocks inside blocks: what a chip looks like between its floorplan and its transistors. */
function drawBlocks(seed, pal) {
  const cw = 1024;
  const ch = Math.round((cw * D) / W);
  const [cv, ctx] = makeCanvas(cw, ch);
  const rand = rng(seed);
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, cw, ch);
  const leaf = (x, y, w, h) => {
    const g = pal.gutter;
    x += g;
    y += g;
    w -= 2 * g;
    h -= 2 * g;
    if (w < 6 || h < 6) return;
    ctx.fillStyle = pal.fills[Math.floor(rand() * pal.fills.length)];
    ctx.fillRect(x, y, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = pal.hatch;
    ctx.lineWidth = pal.hatchWidth;
    const kind = rand();
    if (kind < 0.55) {
      // rows of logic
      for (let ly = y + pal.step; ly < y + h; ly += pal.step) {
        ctx.beginPath();
        ctx.moveTo(x, ly);
        ctx.lineTo(x + w, ly);
        ctx.stroke();
      }
    } else if (kind < 0.8) {
      // a block of memory: a fine regular grid
      for (let lx = x + pal.step * 0.7; lx < x + w; lx += pal.step * 0.7) {
        ctx.beginPath();
        ctx.moveTo(lx, y);
        ctx.lineTo(lx, y + h);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  };
  const split = (x, y, w, h, depth) => {
    if (depth === 0 || w < 90 || h < 90) return leaf(x, y, w, h);
    const across = w > h * 1.15 ? true : h > w * 1.15 ? false : rand() > 0.5;
    const f = 0.3 + rand() * 0.4;
    if (across) {
      split(x, y, w * f, h, depth - 1);
      split(x + w * f, y, w * (1 - f), h, depth - 1);
    } else {
      split(x, y, w, h * f, depth - 1);
      split(x, y + h * f, w, h * (1 - f), depth - 1);
    }
  };
  split(0, 0, cw, ch, 5);
  return cv;
}

function plate(ctx, text, cx, cy, size, turned) {
  ctx.save();
  ctx.translate(cx, cy);
  if (turned) ctx.rotate(-Math.PI / 2);
  ctx.font = `700 ${size}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(16,14,26,0.66)';
  ctx.beginPath();
  ctx.roundRect(-tw / 2 - size * 0.3, -size * 0.58, tw + size * 0.6, size * 1.16, size * 0.16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 0, size * 0.04);
  ctx.restore();
}

/** One tile of the die, with what is inside it drawn in. Returns where the next level goes. */
function detailTile(ctx, x, y, w, h) {
  const rand = rng(41);
  // four math units across the top
  const uy = y + h * 0.1;
  const uh = h * 0.38;
  for (let k = 0; k < 4; k++) {
    const ux = x + w * (0.1655 + 0.2 * k - 0.085);
    ctx.fillStyle = '#c3b1ef';
    ctx.fillRect(ux, uy, w * 0.17, uh);
    ctx.strokeStyle = '#a996e0';
    ctx.lineWidth = 2;
    for (let i = 1; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(ux, uy + (uh * i) / 9);
      ctx.lineTo(ux + w * 0.17, uy + (uh * i) / 9);
      ctx.stroke();
    }
    ctx.strokeStyle = '#917ad8';
    ctx.lineWidth = 4;
    ctx.strokeRect(ux, uy, w * 0.17, uh);
  }
  // the scratchpad memory, the scheduler, and the wiring that leaves the tile
  const my = y + h * 0.555;
  const mh = h * 0.2;
  ctx.fillStyle = '#2c2160';
  ctx.fillRect(x + w * 0.08, my, w * 0.52, mh);
  ctx.strokeStyle = '#5d4aa6';
  ctx.lineWidth = 3;
  for (let lx = x + w * 0.08 + 8; lx < x + w * 0.6; lx += 11) {
    ctx.beginPath();
    ctx.moveTo(lx, my + 6);
    ctx.lineTo(lx, my + mh - 6);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2970';
  ctx.fillRect(x + w * 0.64, my, w * 0.28, mh);
  ctx.fillStyle = '#8f7ad6';
  for (let i = 0; i < 90; i++) ctx.fillRect(x + w * 0.645 + rand() * w * 0.25, my + 6 + rand() * (mh - 22), 8 + rand() * 26, 5 + rand() * 9);
  ctx.strokeStyle = '#3a2970';
  ctx.lineWidth = 9;
  for (let i = 0; i < 3; i++) {
    const ly = y + h * (0.81 + i * 0.045);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.08, ly);
    ctx.lineTo(x + w * 0.92, ly);
    ctx.stroke();
  }
  plate(ctx, 'Math unit', x + w * 0.1655, uy + uh / 2, 46, true);
  plate(ctx, 'Scratchpad memory', x + w * 0.34, my + mh / 2, 46);
  plate(ctx, 'Scheduler', x + w * 0.78, my + mh / 2, 46);
  return { x: x + w * 0.3655, y: uy + uh * 0.5 };
}

const boxAt = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

export function createPattern() {
  const group = new THREE.Group();

  // the rectangle everything happens in: nothing is drawn outside it while zooming
  const WINDOW = [
    new THREE.Plane(new V3(1, 0, 0), W / 2),
    new THREE.Plane(new V3(-1, 0, 0), W / 2),
    new THREE.Plane(new V3(0, 0, 1), D / 2),
    new THREE.Plane(new V3(0, 0, -1), D / 2),
  ];

  // ================= the die, and the levels of the zoom =================
  const dieSide = solid(C.siliconDark, { roughness: 0.4 });
  const dieSlab = new THREE.Mesh(new THREE.BoxGeometry(W, TOP, D), [dieSide, dieSide, solid(0x1d1b28, { roughness: 0.5 }), dieSide, dieSide, dieSide]);
  dieSlab.position.y = TOP / 2;
  dieSlab.castShadow = dieSlab.receiveShadow = true;
  addEdges(dieSlab, inkLine(0.8));
  group.add(dieSlab);

  // where floorplan.js puts one tile of a cluster, so the zoom can aim at it
  const FW = 1404;
  const FH = 1612;
  const gpc = DIE_LAYOUT.L.find((b) => b.id === 'gpc1').r;
  const PAD = 9;
  const bw = (gpc[2] - gpc[0]) * FW;
  const bh = (gpc[3] - gpc[1]) * FH;
  const tw = (bw - PAD * 5) / 4;
  const th = (bh - PAD * 6) / 5;
  const tile = { x: gpc[0] * FW + PAD + (tw + PAD), y: gpc[1] * FH + PAD + 2 * (th + PAD) };
  const bc = [(gpc[0] + gpc[2]) / 2, (gpc[1] + gpc[3]) / 2]; // centre of the cluster
  const bhalf = (gpc[3] - gpc[1]) / 2;
  const tc = [(tile.x + tw / 2) / FW, (tile.y + th / 2) / FH]; // centre of the tile
  const thalf = (tw + 1) / FW / 2;
  const R1 = [bc[0] - bhalf, bc[1] - bhalf, bc[0] + bhalf, bc[1] + bhalf];
  const R2 = [tc[0] - thalf, tc[1] - thalf, tc[0] + thalf, tc[1] + thalf];

  const tileCanvas = drawFloorplanRegion('L', R2, 1024, { labels: false });
  const k2 = 1024 / ((R2[2] - R2[0]) * FW);
  const unit = detailTile(tileCanvas.getContext('2d'), (tile.x - R2[0] * FW) * k2, (tile.y - R2[1] * FH) * k2, tw * k2, th * k2);
  const UNIT_PX = 150; // how much of the tile's picture the next level covers

  // `c`: where the next level sits in this one (from its centre, in units).
  // `r`: how many times smaller the next one is. `name`: what its frame is labelled.
  const LV = [
    { canvas: drawFloorplan('L'), c: [(bc[0] - 0.5) * W, (bc[1] - 0.5) * D], r: 1 / (2 * bhalf) },
    { canvas: drawFloorplanRegion('L', R1, 1024, { labels: false }), c: [((tc[0] - bc[0]) / (2 * bhalf)) * W, ((tc[1] - bc[1]) / (2 * bhalf)) * D], r: bhalf / thalf, name: 'One cluster', fade: [0.45, 0.8] },
    { canvas: tileCanvas, c: [(unit.x / 1024 - 0.5) * W, (unit.y / tileCanvas.height - 0.5) * D], r: 1024 / UNIT_PX, name: 'One tile' },
    { canvas: drawBlocks(5, { bg: '#7d68c4', gutter: 5, fills: ['#cbbcf2', '#b7a4ea', '#a996e0', '#d5c9f5', '#bfaeee'], hatch: 'rgba(74,52,134,0.3)', hatchWidth: 2, step: 13, line: '#6a4fb0' }), c: [0, 0], r: 6, name: 'One math unit' },
    { canvas: drawBlocks(9, { bg: '#7f7a86', gutter: 4, fills: ['#c2b1a0', '#b5a493', '#cbbcab', '#ab9c8e', '#bcaa9a'], hatch: 'rgba(110,72,36,0.34)', hatchWidth: 2, step: 9, line: '#6d6470' }), c: [0, 0], r: 0 },
    { canvas: drawLayout(360, false), c: [0, 0], r: 5 },
    { canvas: drawLayout(72, true), c: [0, 0], r: 5 },
  ];
  // the zoom at which each level fills the rectangle; the last one is the patch itself
  const zAt = [1];
  LV.forEach((lv, i) => {
    if (!lv.r) lv.r = DIE_NM / UNIT_NM / 360 / zAt[i]; // whatever brings the next level to 360 units across
    zAt.push(zAt[i] * lv.r);
  });
  const Z_END = zAt[LV.length];
  // the point being zoomed into, measured in each level's own units
  const focus = LV.map(() => [0, 0]);
  for (let i = LV.length - 1; i >= 0; i--) {
    const next = focus[i + 1] || [0, 0];
    focus[i] = [LV[i].c[0] + next[0] / LV[i].r, LV[i].c[1] + next[1] / LV[i].r];
  }

  const planeGeo = new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2);
  const barGeo = new THREE.BoxGeometry(1, 1, 1);
  const frameMat = (hex) => new THREE.MeshBasicMaterial({ color: hex, transparent: true, depthTest: false, clippingPlanes: WINDOW });
  LV.forEach((lv, i) => {
    lv.mesh = new THREE.Mesh(
      planeGeo,
      new THREE.MeshStandardMaterial({ map: canvasTexture(lv.canvas), roughness: 0.55, transparent: true, depthWrite: false, clippingPlanes: WINDOW })
    );
    lv.mesh.position.y = TOP + 0.02 * (i + 1);
    lv.mesh.renderOrder = 10 + i;
    lv.mesh.receiveShadow = false;
    lv.mesh.raycast = () => {};
    group.add(lv.mesh);
    lv.at = new V3();
    lv.s = 1;
  });
  // a frame round each level, and round the patch: the box you are about to go into
  const frames = [...LV.slice(1), { patch: true }].map((lv, n) => {
    const mat = frameMat(n < 3 ? C.yellow : C.ink);
    const bars = [0, 1, 2, 3].map(() => {
      const b = new THREE.Mesh(barGeo, mat);
      b.renderOrder = 40;
      b.raycast = () => {};
      group.add(b);
      return b;
    });
    return { lv, mat, bars, at: new V3(), s: 0, on: false };
  });

  // ================= the patch =================
  const patch = new THREE.Group();
  group.add(patch);
  const edge = inkLine(0.55);
  const bulk = new THREE.Mesh(new THREE.BoxGeometry(W, 0.7, D), solid(C.silicon));
  bulk.position.y = 0.35;
  const oxide = new THREE.Mesh(new THREE.BoxGeometry(W, 0.45, D), solid(C.oxide, { roughness: 0.5 }));
  oxide.position.y = 0.925;
  for (const m of [bulk, oxide]) {
    m.castShadow = m.receiveShadow = true;
    addEdges(m, edge);
    patch.add(m);
  }

  const mat = {
    fin: solid(0x8fa3b5, { roughness: 0.5 }),
    ins: solid(C.hafnium, { roughness: 0.5 }),
    tin: solid(C.tin, { metalness: 0.5, roughness: 0.4 }),
    w: solid(C.tungsten, { metalness: 0.5, roughness: 0.45 }),
    sd: solid(C.epi, { roughness: 0.55 }),
    plug: solid(0x6f7982, { metalness: 0.5, roughness: 0.45 }),
    cu1: solid(C.copper, { metalness: 0.6, roughness: 0.38 }),
    cu2: solid(C.copper, { metalness: 0.6, roughness: 0.38 }),
  };
  const restEdge = inkLine(0.5);
  const pale = new THREE.Color(C.oxide);
  const restMats = Object.values(mat).map((m) => ({ m, base: m.color.clone() }));

  // every crossing but one, merged layer by layer
  const geo = { fin: [], ins: [], tin: [], w: [], sd: [], plug: [], cu1: [], cu2: [] };
  for (const k of ROWS) {
    const z = k * FIN_PITCH;
    const mine = k === 0;
    // fins: the middle of one row belongs to the transistor the story ends on
    if (mine) {
      geo.fin.push(boxAt(TOI.x - 2.8 + FIN_END, 1.25, 0.34, (TOI.x - 2.8 - FIN_END) / 2, 1.325, z));
      geo.fin.push(boxAt(FIN_END - (TOI.x + 2.8), 1.25, 0.34, (TOI.x + 2.8 + FIN_END) / 2, 1.325, z));
    } else geo.fin.push(boxAt(FIN_END * 2, 1.25, 0.34, 0, 1.325, z));
    for (const g of GATES) {
      if (mine && g === TOI.x) continue;
      geo.ins.push(uShape(0.25, 2.03, 0.17, 1.95, 1.15, 1.1).translate(g, 0, z));
      geo.tin.push(uShape(0.32, 2.1, 0.25, 2.03, 1.15, 1.05).translate(g, 0, z));
      geo.w.push(uShape(1.3, 2.45, 0.32, 2.1, 1.15, 1.0).translate(g, 0, z));
      geo.plug.push(boxAt(0.5, 0.8, 0.5, g, 2.85, z - 0.8));
      geo.cu1.push(boxAt(0.7, 0.35, 1.6, g, 3.425, z - 1.3));
    }
    for (const c of COLS) {
      if (mine && Math.abs(c - TOI.x) < 2) continue;
      geo.sd.push(new THREE.BoxGeometry(1.25, 0.8, 0.8).rotateX(Math.PI / 4).translate(c, 1.72, z));
      geo.plug.push(boxAt(0.55, 1.05, 0.55, c, 2.725, z));
      geo.cu1.push(boxAt(0.7, 0.35, 2.6, c, 3.425, z + 0.7));
      if (isDrain(c)) geo.cu2.push(boxAt(0.4, 0.35, 0.4, c, 3.775, z + 1.5));
    }
    for (const [a, b] of topWires(k, -FIN_END, FIN_END)) {
      if (mine && a < TOI.x && b > TOI.x) continue;
      geo.cu2.push(boxAt(b - a, 0.35, 0.7, (a + b) / 2, 4.125, z + 1.5));
    }
  }
  const merged = (list, material) => {
    const m = new THREE.Mesh(mergeGeometries(list), material);
    m.castShadow = m.receiveShadow = true;
    m.raycast = () => {};
    addEdges(m, restEdge);
    return m;
  };

  // the one transistor, with every part in its layer
  const toi = createTransistor({ finLength: 5.6, slab: false });
  toi.group.position.set(TOI.x, 0, TOI.z);
  patch.add(toi.group); // what is left in it: the charge carriers
  const holder = () => {
    const outer = new THREE.Group();
    const inner = new THREE.Group();
    inner.position.set(TOI.x, 0, TOI.z);
    outer.add(inner);
    patch.add(outer);
    return { outer, inner };
  };
  const made = { fin: ['fin'], gate: ['ins', 'tin', 'w'], contact: ['plug'], m1: ['cu1'], m2: ['cu2'] };
  for (const L of LAYERS) {
    L.rest = new THREE.Group();
    for (const key of made[L.id]) L.rest.add(merged(geo[key], mat[key]));
    patch.add(L.rest);
    L.mine = holder();
    // the drawing this layer is printed from, shown as a sheet while it is lifted clear
    const outline = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints([new V3(-W / 2, 0, -D / 2), new V3(W / 2, 0, -D / 2), new V3(W / 2, 0, D / 2), new V3(-W / 2, 0, D / 2)]),
      inkLine(0.7)
    );
    const fill = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));
    L.sheet = new THREE.Group();
    L.sheet.add(fill, outline);
    L.sheetFill = fill.material;
    L.sheetLine = outline.material;
    patch.add(L.sheet);
    L.bottom = L.flat;
  }
  const sdRest = merged(geo.sd, mat.sd);
  patch.add(sdRest);
  const sdMine = holder();
  for (const part of toi.parts) {
    const L = LAYERS.find((l) => l.id === part.userData.layer);
    (L ? L.mine.inner : sdMine.inner).add(part);
  }
  for (const c of toi.carriers) c.visible = false;

  /** Squash a layer to a thin drawing (s near 0) or let it stand (s = 1), with its foot at `bottom`. */
  const place = (g, base, s, bottom) => {
    g.scale.y = s;
    g.position.y = bottom - s * base;
  };
  const grow = (g, s) => {
    g.visible = s > 0.002;
    g.scale.y = Math.max(0.002, s);
    g.position.y = 1.72 * (1 - s);
  };
  const violet = new THREE.Color(C.euv);
  const white = new THREE.Color(0xffffff);

  // ================= what the two steps show =================
  const readout = { phase: 'die', nm: DIE_NM, layer: 0, name: '' };
  const view = { mode: 'pattern', u: 0, zoom: 1, lift: 0, built: 0 };

  function setZoom(Z) {
    view.zoom = Z;
    const done = Z >= Z_END * 0.9999;
    // the point being zoomed into drifts to the middle as the zoom begins
    const fx = focus[0][0] / Z;
    const fz = focus[0][1] / Z;
    LV.forEach((lv, i) => {
      lv.s = Z / zAt[i];
      lv.at.set(fx - focus[i][0] * lv.s, 0, fz - focus[i][1] * lv.s);
    });
    const covers = (at, s) => at.x - (W / 2) * s <= -W / 2 && at.x + (W / 2) * s >= W / 2 && at.z - (D / 2) * s <= -D / 2 && at.z + (D / 2) * s >= D / 2;
    const ps = Z / Z_END; // the patch
    LV.forEach((lv, i) => {
      const next = LV[i + 1];
      const [f0, f1] = lv.fade || [0.3, 0.75];
      const alpha = i === 0 ? 1 : smoothstep(f0, f1, lv.s);
      // gone once the level inside it hides it completely
      const hidden = done || (next ? covers(next.at, next.s) && smoothstep(...(next.fade || [0.3, 0.75]), next.s) >= 1 : ps >= 1);
      lv.mesh.visible = !hidden && alpha > 0.003 && lv.s < 60;
      if (!lv.mesh.visible) return;
      lv.mesh.scale.set(lv.s, 1, lv.s);
      lv.mesh.position.x = lv.at.x;
      lv.mesh.position.z = lv.at.z;
      lv.mesh.material.opacity = alpha;
    });
    frames.forEach((f) => {
      const s = f.lv.patch ? ps : f.lv.s;
      if (f.lv.patch) f.at.set(0, 0, 0);
      else f.at.copy(f.lv.at);
      f.s = s;
      // the die is shown whole before any frame appears
      const a = smoothstep(0.035, 0.09, s) * smoothstep(1.02, 1.25, Z);
      f.on = !done && a > 0.01 && s < 1.9 && !(f.lv.patch && s >= 1);
      for (const b of f.bars) b.visible = f.on;
      if (!f.on) return;
      f.mat.opacity = a;
      const hw = (W / 2) * s;
      const hd = (D / 2) * s;
      const t = 0.085;
      const y = TOP + 0.3;
      f.bars[0].position.set(f.at.x, y, f.at.z - hd);
      f.bars[0].scale.set(2 * hw + t, 0.01, t);
      f.bars[1].position.set(f.at.x, y, f.at.z + hd);
      f.bars[1].scale.set(2 * hw + t, 0.01, t);
      f.bars[2].position.set(f.at.x - hw, y, f.at.z);
      f.bars[2].scale.set(t, 0.01, 2 * hd + t);
      f.bars[3].position.set(f.at.x + hw, y, f.at.z);
      f.bars[3].scale.set(t, 0.01, 2 * hd + t);
    });
    // the patch arrives as the last thing zoomed into, flush with the top of the die
    const s = Math.min(1, ps);
    patch.visible = ps > 0.25;
    patch.scale.setScalar(s);
    patch.position.y = done ? 0 : TOP * (1 - s) + 0.2;
    dieSlab.visible = !done;
  }

  function setLayers(liftK, buildK, flattenK) {
    for (const L of LAYERS) {
      const [t0, t1] = BUILD[L.id];
      const b = span(buildK, t0, t1);
      const down = easeInOutCubic(span(b, 0, 0.42));
      const up = easeInOutCubic(span(b, 0.42, 1));
      L.bottom = lerp(lerp(L.flat, L.stack, liftK), L.base, down);
      L.solid = up;
      const s = lerp(EPS, 1, up);
      place(L.mine.outer, L.base, s, L.bottom);
      // in the last step every crossing but one lies back down into the drawing
      place(L.rest, L.base, lerp(s, EPS, flattenK), lerp(L.bottom, L.flat, flattenK));
      // the sheet: seen while the drawing hangs clear, lit violet as it is printed
      const clear = clamp((L.bottom - TOP - 0.25) / 0.8);
      const show = Math.max(clear, down > 0.02 ? 1 : 0) * (1 - up) * (liftK > 0.02 ? 1 : 0);
      L.sheet.visible = show > 0.01;
      L.sheet.position.y = L.bottom - 0.015;
      const flash = smoothstep(0.75, 1, down) * (1 - up);
      L.sheetFill.color.copy(white).lerp(violet, flash);
      L.sheetFill.opacity = show * lerp(0.14, 0.5, flash);
      L.sheetLine.opacity = show * 0.7;
    }
    // source and drain are not printed: they are grown on the fin either side of each gate
    const g = easeOutCubic(span(buildK, BUILD.sd[0], BUILD.sd[1]));
    grow(sdMine.outer, g);
    grow(sdRest, g * (1 - flattenK));
    for (const { m, base } of restMats) m.color.copy(base).lerp(pale, flattenK * 0.86);
    restEdge.opacity = lerp(0.5, 0.13, flattenK);
    view.lift = liftK;
    view.built = buildK;
  }

  /** The first of the two steps: the die, the zoom, the flat pattern, the stack, the build. */
  function setPattern(u) {
    view.mode = 'pattern';
    view.u = u;
    const zt = span(u, T.zoom0, T.zoom1);
    const Z = Math.exp(Math.log(Z_END) * (0.55 * zt + 0.45 * smoothstep(0, 1, zt)));
    setZoom(Z);
    const buildK = span(u, T.build0, T.build1);
    setLayers(easeInOutCubic(span(u, T.lift0, T.lift1)), buildK, 0);
    for (const c of toi.carriers) c.visible = false;
    toi.setOn(false);
    let layer = 0;
    LAYERS.forEach((L, i) => {
      if (buildK > BUILD[L.id][0]) layer = i + 1;
    });
    readout.nm = DIE_NM / Z;
    readout.layer = layer;
    readout.name = layer ? LAYERS[layer - 1].name : '';
    readout.phase = u < T.zoom0 ? 'die' : zt < 1 ? 'zoom' : u < T.lift0 - 0.01 ? 'flat' : buildK <= 0 ? 'stack' : buildK < 1 ? 'build' : 'built';
  }

  /** The second: close in on one crossing, and switch it. */
  function setSwitch(u) {
    view.mode = 'switch';
    view.u = u;
    setZoom(Z_END);
    setLayers(1, 1, easeInOutCubic(span(u, 0.03, 0.2)));
    for (const c of toi.carriers) c.visible = u > 0.16;
    readout.phase = u < 0.24 ? 'arrive' : 'switch';
  }

  // ---------- where the camera stands ----------
  // `side` pushes the picture toward the free half of a wide screen, as a share of the distance
  const VIEW = {
    intro: { tx: 0, ty: 0.6, tz: 0, yaw: 0.5, pitch: 0.7, dist: 76, side: 0.05 },
    top: { tx: 0, ty: TOP, tz: 0, yaw: 0, pitch: 1.45, dist: 61, side: 0.045 },
    stack: { tx: 0, ty: 5.2, tz: 0, yaw: 0.6, pitch: 0.34, dist: 86, side: 0.03 },
    build: { tx: 0, ty: 3.2, tz: 0, yaw: 0.74, pitch: 0.4, dist: 76, side: 0.03 },
    done: { tx: 0, ty: 2.4, tz: 0, yaw: 0.86, pitch: 0.42, dist: 72, side: 0.03 },
    // (`near`: how close to stand where the picture has a narrow screen to itself)
    toi: { tx: TOI.x, ty: 2.25, tz: TOI.z, yaw: 0.86, pitch: 0.34, dist: 31, near: 23, side: 0 },
    toiEnd: { tx: TOI.x, ty: 2.25, tz: TOI.z, yaw: 0.52, pitch: 0.34, dist: 31, near: 23, side: 0 },
  };
  const KEYS = {
    pattern: [
      [0, 'intro'],
      [0.012, 'intro'],
      [0.075, 'top'],
      [0.5, 'top'],
      [0.575, 'stack'],
      [0.62, 'stack'],
      [0.9, 'build'],
      [1, 'done'],
    ],
    switch: [
      [0, 'done'],
      [0.22, 'toi'],
      [1, 'toiEnd'],
    ],
  };
  function pose(mode, u, out, narrow = false) {
    const keys = KEYS[mode];
    let i = 0;
    while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
    const a = VIEW[keys[i][1]];
    const b = VIEW[keys[i + 1][1]];
    const t = span(u, keys[i][0], keys[i + 1][0]);
    const k = mode === 'switch' && i === 1 ? t : easeInOutCubic(t);
    for (const key of ['tx', 'ty', 'tz', 'yaw', 'pitch', 'dist']) out[key] = lerp(a[key], b[key], k);
    if (!narrow) {
      const shift = lerp(a.side, b.side, k) * out.dist;
      out.tx -= Math.cos(out.yaw) * shift;
      out.tz += Math.sin(out.yaw) * shift;
    } else out.dist = lerp(a.near ?? a.dist, b.near ?? b.dist, k);
    out.fov = 20;
    return out;
  }

  // ---------- labels ----------
  const tagList = [];
  const tagAt = (id, text, x, y, z, dir) => tagList.push({ id, text, at: new V3(x, y, z), dir });
  function tags() {
    tagList.length = 0;
    const u = view.u;
    if (view.mode !== 'pattern') return tagList;
    if (u < 0.06) tagAt('die', 'One die', 0, TOP, -D / 2, 'n');
    // name the box being zoomed into, while it is small enough to read as a box
    for (const f of frames) {
      if (!f.on || f.s < 0.14 || f.s > 0.62) continue;
      const name = f.lv.patch ? 'Twenty transistors' : f.lv.name;
      if (name) tagAt(`frame:${name}`, name, clamp(f.at.x, -W / 2 + 1.6, W / 2 - 1.6), TOP + 0.3, Math.max(-D / 2 + 0.2, f.at.z - (D / 2) * f.s), 'n');
    }
    if (readout.phase === 'flat') {
      tagAt('fin', 'A fin of silicon', -FIN_END, TOP, FIN_PITCH, 'w');
      tagAt('gate', 'A gate', GATES[1], TOP, -2 * FIN_PITCH - 1.3, 'n');
      tagAt('wire', 'A copper wire', COLS[3], TOP, 2 * FIN_PITCH + 2.0, 's');
    }
    if (u > T.lift0 + 0.03 && u < T.build1 + 0.01) {
      LAYERS.forEach((L, i) => {
        // a layer keeps its label until the next one starts to come down
        const next = LAYERS[i + 1];
        if (next && view.built > BUILD[next.id][0] + 0.03) return;
        if (!next && view.built >= 1) return;
        const going = view.built > BUILD[L.id][0];
        tagAt(`layer:${L.id}`, going ? `${i + 1}  ${L.tag}` : `${i + 1}  ${L.name}`, W / 2, L.bottom + (L.solid || 0) * L.height * 0.5, 0, 'e');
      });
    }
    return tagList;
  }

  setPattern(0);

  return {
    group,
    groundY: -0.01,
    toi,
    set: (mode, u) => (mode === 'switch' ? setSwitch(u) : setPattern(u)),
    pose,
    tags,
    readout,
    update(time, dt) {
      toi.update(time, dt);
    },
  };
}
