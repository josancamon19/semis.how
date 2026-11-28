// ---------------------------------------------------------------------------------
// The side path off step 10: four things that can be done with
// a printed wafer, set out in a row. The camera moves along the row, one at a time.
//
//   0  cut it into dies and give each one memory stacks   (the path the page follows)
//   1  keep the largest square as a single chip           (Cerebras)
//   2  chips with their memory inside, many in a chain    (Groq)
//   3  one model's numbers printed into the chip          (Taalas)
//
// One colour rule holds across all four: yellow is memory. Where the yellow sits is
// the difference between the designs. Red is a flaw.
//
// One unit is 40 mm, so a 300 mm wafer is 7.5 across. Sizes of the wafer, the dies
// and the square are to scale; the chips of 2 and 3 are drawn larger than life.
// Each of the four can be poked: see click().
// ---------------------------------------------------------------------------------
import * as THREE from 'three';
import { C, solid, addEdges, inkLine } from './palette.js';
import { clamp, lerp, smoothstep, rng, easeOutCubic } from '../lib/util.js';
import { rig, lerpRig } from './objstage.js';

const GAP = 9.5; // from one of the four to the next
const R = 3.75; // wafer radius
const H = 2.6875; // half the side of the square Cerebras keeps: 215 mm
const TONE = { wafer: 0x2b2e39, die: 0x4d5864, one: 0x62758b, chip: 0xcfd5d8, wire: 0xe4eaee, mem: C.yellow, memSet: 0xb8962a };

const _o = new THREE.Object3D();
const _c = new THREE.Color();
const _d = new THREE.Color();
function place(mesh, i, x, y, z, sx = 1, sy = 1, sz = 1) {
  _o.position.set(x, y, z);
  _o.scale.set(Math.max(sx, 1e-4), Math.max(sy, 1e-4), Math.max(sz, 1e-4));
  _o.updateMatrix();
  mesh.setMatrixAt(i, _o.matrix);
}
const tint = (mesh, i, a, b = a, k = 0) => mesh.setColorAt(i, _c.set(a).lerp(_d.set(b), k));
const flush = (mesh) => {
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
};
const flat = (color, opts) => new THREE.MeshBasicMaterial({ color, ...opts });
const many = (count, material = solid(0xffffff, { roughness: 0.55 })) => {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, count);
  m.frustumCulled = false;
  for (let i = 0; i < count; i++) {
    m.setColorAt(i, _c.set(0xffffff));
    place(m, i, 0, -50, 0, 0, 0, 0);
  }
  return m;
};
const box = (w, h, d, material) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  addEdges(m, inkLine(0.45));
  return m;
};
/** A flat outline, laid on the ground and given the wafer's thickness. */
function slab(points, material) {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: 0.05, bevelEnabled: false, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geo, material);
}

export function createDetour() {
  const group = new THREE.Group();
  const rnd = rng(21);
  const st = { stop: 0, u: 0, camX: 0, p: [0, 0, 0, 0], now: 0, dead: new Set(), flaws: [], pulses: [], sent: 0, deny: -9 };
  const subs = [0, 1, 2, 3].map((i) => {
    const g = new THREE.Group();
    g.position.x = i * GAP;
    group.add(g);
    return g;
  });
  const waferMat = () => solid(TONE.wafer, { roughness: 0.38, metalness: 0.25 });

  // ---------- 0: cut it up ----------
  const A = subs[0];
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.05, 96), waferMat());
  disc.position.y = 0.025;
  A.add(disc);
  const DW = 0.65;
  const DD = 0.825; // one exposure: 26 by 33 mm
  const dies = [];
  for (let i = -6; i < 6; i++)
    for (let j = -5; j < 5; j++) {
      const x = (i + 0.5) * DW;
      const z = (j + 0.5) * DD;
      if (Math.hypot(Math.abs(x) + DW / 2, Math.abs(z) + DD / 2) <= R - 0.06) dies.push({ x, z, h: rnd() });
    }
  // the two dies that end up in the package: neighbours on the wafer, either side of its centre line
  const chosen = dies.findIndex((d) => d.x > 0 && d.x < DW && d.z > 0 && d.z < DD);
  const mate = dies.findIndex((d) => d.x < 0 && d.x > -DW && d.z > 0 && d.z < DD);
  const PAIR = 0.34; // how far each sits from the middle of the package
  const dieMesh = many(dies.length);
  A.add(dieMesh);
  const PY = 2.1; // where the package is put together, above the wafer
  const plate = box(2.5, 0.05, 1.5, solid(C.interposer));
  plate.position.y = PY;
  A.add(plate);
  const stacks = [];
  for (const side of [-1, 1])
    for (let k = 0; k < 4; k++) {
      const m = box(0.27, 0.2, 0.27, solid(TONE.mem, { roughness: 0.6 }));
      m.userData.at = { x: side * 0.9, z: (k - 1.5) * 0.31, side };
      A.add(m);
      stacks.push(m);
    }
  // the numbers on their way from a stack to the die
  const hops = many(stacks.length * 2, flat(TONE.mem));
  A.add(hops);

  function drawA(p, time) {
    const lift = smoothstep(0.1, 0.4, p);
    const spread = smoothstep(0.15, 0.5, p);
    const take = smoothstep(0.42, 0.72, p);
    dies.forEach((d, i) => {
      const dead = st.dead.has(i);
      const s = 1 + 0.2 * spread;
      let x = d.x * s;
      // sawn apart and lifted, then set back down as one of them is taken away;
      // a flawed die is left where it lies
      let y = 0.065 + (dead ? 0 : lift * (0.16 + 0.12 * d.h) * (1 - 0.7 * take));
      let z = d.z * s;
      if (i === chosen || i === mate) {
        x = lerp(x, i === chosen ? PAIR : -PAIR, take);
        y = lerp(y, PY + 0.04, take);
        z = lerp(z, 0, take);
      }
      place(dieMesh, i, x, y, z, DW - 0.035, 0.022, DD - 0.035);
      tint(dieMesh, i, dead ? C.bad : TONE.die);
    });
    flush(dieMesh);
    const pk = smoothstep(0.48, 0.72, p);
    plate.visible = pk > 0.01;
    plate.scale.setScalar(Math.max(pk, 1e-3));
    const run = smoothstep(0.9, 1, p);
    stacks.forEach((m, k) => {
      const s = smoothstep(0.66 + k * 0.025, 0.84 + k * 0.025, p);
      m.visible = s > 0.01;
      m.position.set(m.userData.at.x, PY + 0.125 + (1 - s) * 1.1, m.userData.at.z);
      for (let n = 0; n < 2; n++) {
        const f = (time * 0.85 + k * 0.37 + n * 0.5) % 1;
        place(hops, k * 2 + n, lerp(m.userData.at.x, m.userData.at.side * 0.4, f), PY + 0.075, m.userData.at.z, 0.05 * run, 0.02, 0.05 * run);
      }
    });
    flush(hops);
  }

  // ---------- 1: keep it whole ----------
  const B = subs[1];
  // the square, with its corners clipped where it runs past the wafer's edge
  const corePts = [];
  for (let k = 0; k < 240; k++) {
    const a = (k / 240) * Math.PI * 2;
    const r = Math.min(R, H / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))));
    corePts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  const core = slab(corePts, waferMat());
  B.add(core);
  const th = Math.acos(H / R);
  const cutPts = [];
  for (let k = 0; k <= 40; k++) {
    const a = lerp(-th, th, k / 40);
    cutPts.push(new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R));
  }
  const offcuts = [0, 1, 2, 3].map((k) => {
    const m = slab(cutPts, solid(TONE.wafer, { roughness: 0.38, metalness: 0.25, transparent: true }));
    const pivot = new THREE.Group();
    pivot.rotation.y = (k * Math.PI) / 2;
    pivot.add(m);
    B.add(pivot);
    return m;
  });
  const TW = (2 * H) / 12;
  const TD = (2 * H) / 7; // 84 printed blocks, 12 by 7
  const tiles = [];
  for (let c = 0; c < 12; c++) for (let r = 0; r < 7; r++) tiles.push({ x: -H + (c + 0.5) * TW, z: -H + (r + 0.5) * TD, c, r });
  const tileMesh = many(tiles.length);
  B.add(tileMesh);
  // memory, spread through every block beside the cores that use it
  const specks = [];
  for (const t of tiles) for (const sx of [-0.22, 0.22]) for (let k = 0; k < 4; k++) specks.push({ x: t.x + sx * TW, z: t.z + (k - 1.5) * 0.2 * TD });
  const speckMesh = many(specks.length, flat(TONE.mem));
  B.add(speckMesh);
  specks.forEach((s, i) => place(speckMesh, i, s.x, 0.079, s.z, 0.075, 0.012, 0.075));
  flush(speckMesh);
  // wires across the lines where a saw would have gone
  const links = [];
  for (let c = 0; c < 11; c++) for (let r = 0; r < 7; r++) for (const o of [-0.25, 0.25]) links.push({ x: -H + (c + 1) * TW, z: -H + (r + 0.5 + o) * TD, w: 0.085, d: 0.026, at: c / 11 });
  for (let c = 0; c < 12; c++) for (let r = 0; r < 6; r++) links.push({ x: -H + (c + 0.5) * TW, z: -H + (r + 1) * TD, w: 0.026, d: 0.085, at: c / 11 });
  const linkMesh = many(links.length, flat(TONE.wire));
  B.add(linkMesh);
  const MAXF = 40;
  const seeded = [0, 1, 2].map(() => ({ x: lerp(-H, H, 0.1 + 0.8 * rnd()), z: lerp(-H, H, 0.1 + 0.8 * rnd()), seed: true }));
  st.flaws.push(...seeded);
  // a flaw, and the patch of the chip that is switched off around it
  const haloMesh = many(MAXF, flat(C.ink, { transparent: true, opacity: 0.3 }));
  const flawMesh = many(MAXF, flat(C.bad));
  B.add(haloMesh, flawMesh);

  function drawB(p) {
    const cut = smoothstep(0.1, 0.4, p);
    offcuts.forEach((m) => {
      m.position.set(cut * 1.3, -cut * 0.7, 0);
      m.rotation.z = -cut * 0.5;
      m.material.opacity = 1 - smoothstep(0.55, 1, cut);
      m.visible = cut < 0.999;
    });
    const one = smoothstep(0.74, 0.92, p);
    tiles.forEach((t, i) => {
      place(tileMesh, i, t.x, 0.062, t.z, TW - lerp(0.035, 0.012, one), 0.022, TD - lerp(0.035, 0.012, one));
      tint(tileMesh, i, TONE.die, TONE.one, one);
    });
    flush(tileMesh);
    links.forEach((l, i) => {
      const s = smoothstep(0.42 + 0.22 * l.at, 0.5 + 0.22 * l.at, p);
      place(linkMesh, i, l.x, 0.08, l.z, l.w * s, 0.012, l.d * s);
    });
    flush(linkMesh);
    for (let i = 0; i < MAXF; i++) {
      const f = st.flaws[i];
      // the ones every wafer comes with show up at the end; yours show up when you make them
      const k = !f ? 0 : f.seed ? smoothstep(0.86 + i * 0.03, 0.92 + i * 0.03, p) : easeOutCubic(clamp((st.now - f.t) / 0.5));
      place(flawMesh, i, f ? f.x : 0, 0.092, f ? f.z : 0, 0.075 * k, 0.012, 0.075 * k);
      place(haloMesh, i, f ? f.x : 0, 0.086, f ? f.z : 0, 0.3 * k, 0.008, 0.3 * k);
    }
    flush(flawMesh);
    flush(haloMesh);
  }

  // ---------- 2: memory inside ----------
  const Cg = subs[2];
  const board = box(5.0, 0.07, 2.9, solid(C.mask));
  board.position.y = 0.3;
  Cg.add(board);
  const chips = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) chips.push({ x: (c - 3.5) * 0.58, z: (r - 1.5) * 0.64, n: r * 8 + (r % 2 ? 7 - c : c) });
  const chipBase = many(chips.length, solid(0xffffff, { roughness: 0.6 }));
  const chipLid = many(chips.length, solid(0xffffff, { roughness: 0.35, metalness: 0.3 }));
  const chipMem = many(chips.length, flat(TONE.mem));
  Cg.add(chipBase, chipLid, chipMem);
  const N = chips.length;
  const BEAT = 2.6; // one answer starts down the chain this often, on its own

  function drawC(p, time) {
    const live = smoothstep(0.7, 0.85, p);
    const heads = [(time % BEAT) * 16, ...st.pulses.map((t) => (st.now - t) * 16)];
    chips.forEach((ch, i) => {
      const s = smoothstep(0.02 + 0.5 * (ch.n / N), 0.2 + 0.5 * (ch.n / N), p);
      // the answer is handed down the chain, chip to chip, on a fixed beat: each chip hops as it passes
      let k = 0;
      heads.forEach((h, n) => (k = Math.max(k, clamp(1 - Math.abs(h - ch.n) / 2) * (n ? 1 : live))));
      const y = 0.335 + (1 - s) * 0.9 + 0.09 * k;
      place(chipBase, i, ch.x, y + 0.02, ch.z, 0.46 * s, 0.04, 0.46 * s);
      place(chipLid, i, ch.x, y + 0.065, ch.z, 0.32 * s, 0.05, 0.32 * s);
      place(chipMem, i, ch.x, y + 0.094, ch.z, 0.15 * s, 0.01, 0.15 * s);
      tint(chipBase, i, 0x2c6b58);
      tint(chipLid, i, TONE.chip, 0xffffff, k);
    });
    st.pulses = st.pulses.filter((t) => (st.now - t) * 16 < N + 3);
    flush(chipBase);
    flush(chipLid);
    flush(chipMem);
  }

  // ---------- 3: the model, printed in ----------
  const D = subs[3];
  const sub = box(3.1, 0.06, 3.1, solid(C.mask));
  sub.position.y = 0.3;
  D.add(sub);
  const big = box(2.4, 0.09, 2.4, solid(TONE.die, { roughness: 0.4, metalness: 0.2 }));
  big.position.y = 0.375;
  D.add(big);
  const G = 22;
  const bits = [];
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) bits.push({ x: (i - (G - 1) / 2) * 0.1, z: (j - (G - 1) / 2) * 0.1, one: rnd() > 0.5, at: (i + j) / (2 * G - 2), v: rnd() });
  const bitMesh = many(bits.length, flat(0xffffff));
  D.add(bitMesh);

  function drawD(p, time) {
    // asked to take another model, it shudders and stays as it is
    const no = clamp(1 - (st.now - st.deny) / 0.7);
    bits.forEach((b, i) => {
      const fall = smoothstep(0.12 + 0.5 * b.at, 0.4 + 0.5 * b.at, p);
      const set = smoothstep(0.85, 1, fall);
      place(bitMesh, i, b.x + Math.sin(time * 70 + i) * 0.014 * no, lerp(1.75, 0.425, fall * fall), b.z, 0.072, 0.012, 0.072);
      // loose numbers while they are in the air; part of the pattern once they have landed
      tint(bitMesh, i, b.one ? TONE.mem : 0xf6e7a6, b.one ? TONE.memSet : 0x55606c, set);
      if (no > 0) bitMesh.setColorAt(i, _c.lerp(_d.set(C.bad), no * 0.8));
    });
    flush(bitMesh);
  }

  // ---------- the camera ----------
  const VIEW = [
    (p) => lerpRig({}, rig(0, 0.1, 0, 0.55, 0.8, 27), rig(0, PY - 0.5, 0, 0.9, 0.56, 17), smoothstep(0.45, 0.85, p)),
    (p) => lerpRig({}, rig(GAP, 0, 0, 0.5, 0.82, 27), rig(GAP, 0, 0, 0.18, 1.02, 22.5), smoothstep(0, 0.9, p)),
    (p) => lerpRig({}, rig(2 * GAP, 0.4, 0, -0.6, 0.6, 22), rig(2 * GAP, 0.4, 0, -0.38, 0.72, 20), p),
    (p) => lerpRig({}, rig(3 * GAP, 0.9, 0, 0.75, 0.5, 18), rig(3 * GAP, 0.4, 0, 0.5, 0.8, 15), smoothstep(0.1, 1, p)),
  ];

  const _v = (i, x, y, z) => new THREE.Vector3(i * GAP + x, y, z);
  const TAGS = [
    [
      { at: _v(0, 0, 0.1, R * 0.92), text: `A printed wafer: ${dies.length} dies`, dir: 's', from: 0, to: 0.12 },
      { at: _v(0, -0.1, PY + 0.06, 0.5), text: 'Two dies, one GPU', dir: 's', from: 0.74 },
      { at: _v(0, 1.06, PY + 0.22, -0.1), text: 'Memory, bought in', dir: 'e', from: 0.88 },
    ],
    [
      { at: _v(1, 0, 0.1, R * 0.92), text: 'The same wafer, a different pattern', dir: 's', from: 0, to: 0.1 },
      { at: _v(1, H, 0.1, 0), text: 'Wires across the saw lines', dir: 'e', from: 0.5, to: 0.78 },
      { at: _v(1, 0, 0.1, 0), text: 'One chip, memory all through it', dir: 'n', from: 0.8 },
    ],
    [{ at: _v(2, chips[7].x, 0.5, chips[7].z), text: 'Memory is inside each chip', dir: 'e', from: 0.55 }],
    [
      { at: _v(3, 0, 1.75, 0), text: 'One model’s numbers', dir: 'n', from: 0, to: 0.28 },
      { at: _v(3, 0, 0.45, 0), text: 'Now part of the pattern', dir: 'n', from: 0.95 },
    ],
  ];

  return {
    group,
    groundY: 0,
    /** the one die the story has been looking at, for the camera to start from */
    start: () => rig(dies[chosen].x, 0.07, dies[chosen].z, 0.02, 1.32, 3.6),
    /** which of the five, how far through it, and where the camera is looking along the row */
    set(stop, u, camX) {
      st.stop = stop;
      st.u = u;
      st.camX = camX;
    },
    pose: (stop, u) => VIEW[stop](u),
    tags: () => TAGS[st.stop].filter((t) => st.u >= t.from && st.u <= (t.to ?? 2)),
    stats: () => ({ good: dies.length - st.dead.size, total: dies.length, flaws: st.flaws.length, sent: st.sent }),
    /** what a click can land on at this stop */
    targets(stop) {
      const list = stop === 0 ? [dieMesh] : stop === 1 ? [core] : stop === 2 ? [board, chipLid] : [big, bitMesh];
      for (const m of list) if (m.isInstancedMesh) m.computeBoundingSphere();
      return list;
    },
    /** A click that landed: flaw a die, flaw the wafer, send an answer, ask for another model. */
    click(stop, hit) {
      if (stop === 0) {
        const i = hit.instanceId;
        if (i == null || i === chosen || i === mate) return null;
        if (!st.dead.delete(i)) st.dead.add(i);
      } else if (stop === 1) {
        if (st.flaws.length >= MAXF) return null;
        const at = B.worldToLocal(hit.point.clone());
        st.flaws.push({ x: at.x, z: at.z, t: st.now });
      } else if (stop === 2) {
        st.pulses.push(st.now);
        st.sent++;
      } else if (stop === 3) st.deny = st.now;
      return {};
    },
    update(time, dt) {
      st.now = time;
      const k = st.stop;
      // each of the four keeps its own place in its animation while the camera is elsewhere
      st.p[k] = st.u;
      drawA(st.p[0], time);
      drawB(st.p[1]);
      drawC(st.p[2], time);
      drawD(st.p[3], time);
      subs.forEach((g, i) => (g.visible = Math.abs(st.camX - i * GAP) < GAP * 0.92));
    },
  };
}
