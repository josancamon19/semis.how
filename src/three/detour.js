// ---------------------------------------------------------------------------------
// The side path off step 10: four things that can be done with a printed wafer.
//
//   0  cut it into dies and give each GPU memory stacks   (the path the page follows)
//   1  keep the largest square as a single chip           (Cerebras)
//   2  chips with their memory inside, many in a chain    (Groq)
//   3  one model's numbers printed into the chip          (Taalas)
//
// It is one continuous shot. Nothing is swapped for something else: the same wafer
// is taken apart and remade from stop to stop, and each stop begins by undoing the
// last. The thread through all four is the memory, always yellow. It starts as the
// stacks beside a GPU, comes down as specks all over the wafer, gathers inside each
// chip, and ends as the numbers printed into one. Red is a flaw.
//
// Everything drawn is a function of (stop, how far through it), so it can be played,
// scrubbed and run backwards. One unit is 40 mm, so a 300 mm wafer is 7.5 across.
// The wafer, the dies and the square are to scale; the chips of 2 and 3 are drawn
// larger than life. Each stop can be poked: see click().
// ---------------------------------------------------------------------------------
import * as THREE from 'three';
import { C, solid, addEdges, inkLine } from './palette.js';
import { clamp, lerp, smoothstep as ss, rng, easeOutCubic } from '../lib/util.js';
import { rig, lerpRig } from './objstage.js';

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
  const st = { stop: 0, u: 0, now: 0, dead: new Set(), flaws: [], pulses: [], sent: 0, deny: -9 };
  const waferMat = (extra) => solid(TONE.wafer, { roughness: 0.38, metalness: 0.25, ...extra });

  // ---------- the wafer: a square with its corners clipped, and the four rounded offcuts ----------
  const corePts = [];
  for (let k = 0; k < 240; k++) {
    const a = (k / 240) * Math.PI * 2;
    const r = Math.min(R, H / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))));
    corePts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  const core = slab(corePts, waferMat());
  group.add(core);
  const th = Math.acos(H / R);
  const cutPts = [];
  for (let k = 0; k <= 40; k++) {
    const a = lerp(-th, th, k / 40);
    cutPts.push(new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R));
  }
  const offcuts = [0, 1, 2, 3].map((k) => {
    const m = slab(cutPts, waferMat({ transparent: true }));
    const pivot = new THREE.Group();
    pivot.rotation.y = (k * Math.PI) / 2;
    pivot.add(m);
    group.add(pivot);
    return m;
  });
  // the light that prints a pattern, passing over the wafer
  const scan = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 2 * R), flat(C.euv));
  scan.position.y = 0.1;
  group.add(scan);

  // ---------- 0: GPU dies, and the package two of them end up in ----------
  const DW = 0.65;
  const DD = 0.825; // one exposure: 26 by 33 mm
  const dies = [];
  for (let i = -6; i < 6; i++)
    for (let j = -5; j < 5; j++) {
      const x = (i + 0.5) * DW;
      const z = (j + 0.5) * DD;
      if (Math.hypot(Math.abs(x) + DW / 2, Math.abs(z) + DD / 2) <= R - 0.06) dies.push({ x, z, h: rnd(), sx: (x + R) / (2 * R) });
    }
  // the two dies that end up in the package: neighbours on the wafer, either side of its centre line
  const chosen = dies.findIndex((d) => d.x > 0 && d.x < DW && d.z > 0 && d.z < DD);
  const mate = dies.findIndex((d) => d.x < 0 && d.x > -DW && d.z > 0 && d.z < DD);
  const PAIR = 0.34; // how far each sits from the middle of the package
  const dieMesh = many(dies.length);
  group.add(dieMesh);
  const PY = 2.1; // where the package is put together, above the wafer
  const plate = box(2.5, 0.05, 1.5, solid(C.interposer));
  plate.position.y = PY;
  group.add(plate);
  const stacks = [];
  for (const side of [-1, 1])
    for (let k = 0; k < 4; k++) {
      const m = box(0.27, 0.2, 0.27, solid(TONE.mem, { roughness: 0.6 }));
      m.userData.at = { x: side * 0.9, z: (k - 1.5) * 0.31, side };
      group.add(m);
      stacks.push(m);
    }
  // the numbers on their way from a stack to the die
  const hops = many(stacks.length * 2, flat(TONE.mem));
  group.add(hops);

  // ---------- 1: the wafer as one chip: 84 printed blocks, 12 by 7 ----------
  const TW = (2 * H) / 12;
  const TD = (2 * H) / 7;
  const tiles = [];
  for (let c = 0; c < 12; c++) for (let r = 0; r < 7; r++) tiles.push({ x: -H + (c + 0.5) * TW, z: -H + (r + 0.5) * TD, sx: (-H + (c + 0.5) * TW + R) / (2 * R), c });
  const tileMesh = many(tiles.length);
  group.add(tileMesh);
  // wires across the lines where a saw would have gone
  const links = [];
  for (let c = 0; c < 11; c++) for (let r = 0; r < 7; r++) for (const o of [-0.25, 0.25]) links.push({ x: -H + (c + 1) * TW, z: -H + (r + 0.5 + o) * TD, w: 0.085, d: 0.026, at: c / 11 });
  for (let c = 0; c < 12; c++) for (let r = 0; r < 6; r++) links.push({ x: -H + (c + 0.5) * TW, z: -H + (r + 1) * TD, w: 0.026, d: 0.085, at: c / 11 });
  const linkMesh = many(links.length, flat(TONE.wire));
  group.add(linkMesh);
  const MAXF = 40;
  const seeded = [0, 1, 2].map(() => ({ x: lerp(-H, H, 0.1 + 0.8 * rnd()), z: lerp(-H, H, 0.1 + 0.8 * rnd()), seed: true }));
  st.flaws.push(...seeded);
  // a flaw, and the patch of the chip that is switched off around it
  const haloMesh = many(MAXF, flat(C.ink, { transparent: true, opacity: 0.3 }));
  const flawMesh = many(MAXF, flat(C.bad));
  group.add(haloMesh, flawMesh);

  // ---------- 2: a board of chips. It is made from the square, and becomes the base of 3 ----------
  const BW = 5.0;
  const BD = 2.9;
  const board = box(BW, 0.07, BD, solid(C.mask));
  group.add(board);
  const chips = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) chips.push({ x: (c - 3.5) * 0.58, z: (r - 1.5) * 0.64, n: r * 8 + (r % 2 ? 7 - c : c) });
  const N = chips.length;
  for (const ch of chips) ch.far = Math.hypot(ch.x, ch.z) / Math.hypot(3.5 * 0.58, 1.5 * 0.64);
  const chipBase = many(N, solid(0xffffff, { roughness: 0.6 }));
  const chipLid = many(N, solid(0xffffff, { roughness: 0.35, metalness: 0.3 }));
  const chipMem = many(N, flat(TONE.mem));
  group.add(chipBase, chipLid, chipMem);
  const BEAT = 2.6; // one answer starts down the chain this often, on its own

  // ---------- 3: one chip, with a model's numbers printed into it ----------
  const big = box(2.4, 0.09, 2.4, solid(TONE.die, { roughness: 0.4, metalness: 0.2 }));
  big.position.y = 0.375;
  group.add(big);
  const G = 22;
  const bits = [];
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) bits.push({ x: (i - (G - 1) / 2) * 0.1, z: (j - (G - 1) / 2) * 0.1, one: rnd() > 0.5, at: (i + j) / (2 * G - 2) });

  // ---------- the memory: one set of yellow specks, seen four ways ----------
  // Each speck knows where it sits in a stack, on the wafer, inside a chip, and (for
  // most of them) which printed number it becomes.
  const specks = [];
  for (const t of tiles)
    for (const sx of [-0.22, 0.22])
      for (let k = 0; k < 4; k++) {
        const x = t.x + sx * TW;
        const z = t.z + (k - 1.5) * 0.2 * TD;
        const ci = Math.min(3, Math.floor(((z + H) / (2 * H)) * 4)) * 8 + Math.min(7, Math.floor(((x + H) / (2 * H)) * 8));
        const sk = stacks[specks.length % stacks.length].userData.at;
        specks.push({
          x,
          z,
          sx: (x + R) / (2 * R),
          ci,
          // in a stack, above the wafer
          s: [sk.x + (rnd() - 0.5) * 0.2, PY + 0.04 + rnd() * 0.18, sk.z + (rnd() - 0.5) * 0.2],
          // loose, on its way down
          q: [x * 0.86, 0.95 + rnd() * 0.5, z * 0.86],
          // loose again, over the chip it is going into
          v: [chips[ci].x + (rnd() - 0.5) * 0.34, 0.95 + rnd() * 0.35, chips[ci].z + (rnd() - 0.5) * 0.34],
          // inside that chip
          m: [chips[ci].x + (rnd() - 0.5) * 0.08, 0.43, chips[ci].z + (rnd() - 0.5) * 0.08],
          bit: -1,
          w: rnd(),
        });
      }
  // which specks become the printed numbers: spread evenly over all of them
  const order = specks.map((_, i) => i).sort((a, b) => specks[a].w - specks[b].w);
  bits.forEach((_, k) => (specks[order[k]].bit = k));
  const speckMesh = many(specks.length, flat(0xffffff));
  group.add(speckMesh);

  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

  function draw(k, u, time) {
    // ----- the wafer's dies, lifted and spread, and two of them packaged -----
    // (at stop 1 that is all undone before the wafer is printed again)
    const back = k === 1 ? 1 - ss(0.02, 0.2, u) : 0;
    const lift = k === 0 ? ss(0.1, 0.4, u) : back;
    const spread = k === 0 ? ss(0.15, 0.5, u) : back;
    const take = k === 0 ? ss(0.42, 0.72, u) : back;
    const pack = k === 0 ? ss(0.48, 0.72, u) : back;
    // the printing light crosses the wafer: GPU dies before it, the new pattern behind
    const sweep = k === 0 ? 0 : k === 1 ? ss(0.2, 0.44, u) : 1;
    const beam = lerp(-0.03, 1.13, sweep);
    const behind = (sx) => ss(sx, sx + 0.1, beam);
    scan.visible = sweep > 0.004 && sweep < 0.996;
    scan.position.x = lerp(-R, R, clamp(beam));
    scan.scale.z = Math.sqrt(Math.max(0.02, 1 - Math.pow(lerp(-1, 1, clamp(beam)), 2)));

    dies.forEach((d, i) => {
      const dead = st.dead.has(i);
      const s = 1 + 0.2 * spread;
      const here = 1 - behind(d.sx);
      let x = d.x * s;
      // sawn apart and lifted, then set back down as two of them are taken away;
      // a flawed die is left where it lies
      let y = 0.065 + (dead ? 0 : lift * (0.16 + 0.12 * d.h) * (1 - 0.7 * take));
      let z = d.z * s;
      if (i === chosen || i === mate) {
        x = lerp(x, i === chosen ? PAIR : -PAIR, take);
        y = lerp(y, PY + 0.04, take);
        z = lerp(z, 0, take);
      }
      place(dieMesh, i, x, y, z, (DW - 0.035) * here, 0.022 * here, (DD - 0.035) * here);
      tint(dieMesh, i, dead ? C.bad : TONE.die);
    });
    flush(dieMesh);
    plate.visible = pack > 0.01;
    plate.scale.setScalar(Math.max(pack, 1e-3));
    const run = k === 0 ? ss(0.9, 1, u) : 0;
    // leaving, the stacks do not fly back up: they break into specks (below)
    const whole = k === 0 ? 1 : k === 1 ? 1 - ss(0, 0.14, u) : 0;
    stacks.forEach((m, j) => {
      const s = k === 0 ? ss(0.66 + j * 0.025, 0.84 + j * 0.025, u) : 1;
      m.visible = s > 0.01 && whole > 0.01;
      m.position.set(m.userData.at.x, PY + 0.125 + (1 - s) * 1.1, m.userData.at.z);
      m.scale.setScalar(Math.max(whole, 1e-3));
      for (let n = 0; n < 2; n++) {
        const f = (time * 0.85 + j * 0.37 + n * 0.5) % 1;
        place(hops, j * 2 + n, lerp(m.userData.at.x, m.userData.at.side * 0.4, f), PY + 0.075, m.userData.at.z, 0.05 * run, 0.02, 0.05 * run);
      }
    });
    flush(hops);

    // ----- the square kept as one chip -----
    const cut = k === 0 ? 0 : k === 1 ? ss(0.44, 0.64, u) : 1;
    offcuts.forEach((m) => {
      m.position.set(cut * 1.3, -cut * 0.7, 0);
      m.rotation.z = -cut * 0.5;
      m.material.opacity = 1 - ss(0.55, 1, cut);
      m.visible = cut < 0.999;
    });
    const one = k === 1 ? ss(0.78, 0.92, u) : k === 2 ? 1 : 0;
    // at stop 2 the blocks are cleared off, a column at a time
    const cleared = (c) => (k === 2 ? ss(0.0 + 0.012 * c, 0.1 + 0.012 * c, u) : k > 2 ? 1 : 0);
    tiles.forEach((t, i) => {
      const on = k === 0 ? 0 : behind(t.sx) * (1 - cleared(t.c));
      place(tileMesh, i, t.x, 0.062, t.z, (TW - lerp(0.035, 0.012, one)) * on, 0.022 * on, (TD - lerp(0.035, 0.012, one)) * on);
      tint(tileMesh, i, TONE.die, TONE.one, one);
    });
    flush(tileMesh);
    links.forEach((l, i) => {
      const s = k === 1 ? ss(0.58 + 0.2 * l.at, 0.66 + 0.2 * l.at, u) : k === 2 ? 1 - ss(0, 0.1, u) : 0;
      place(linkMesh, i, l.x, 0.08, l.z, l.w * s, 0.012, l.d * s);
    });
    flush(linkMesh);
    for (let i = 0; i < MAXF; i++) {
      const f = st.flaws[i];
      // the ones every wafer comes with show up at the end; yours show up when you make them
      const shown = k === 1 ? 1 : k === 2 ? 1 - ss(0, 0.1, u) : 0;
      const s = !f ? 0 : shown * (f.seed ? ss(0.9 + i * 0.02, 0.95 + i * 0.02, k === 1 ? u : 1) : easeOutCubic(clamp((st.now - f.t) / 0.5)));
      place(flawMesh, i, f ? f.x : 0, 0.092, f ? f.z : 0, 0.075 * s, 0.012, 0.075 * s);
      place(haloMesh, i, f ? f.x : 0, 0.086, f ? f.z : 0, 0.3 * s, 0.008, 0.3 * s);
    }
    flush(flawMesh);
    flush(haloMesh);

    // ----- the square becomes a board, the board becomes the base of one chip -----
    const made = k < 2 ? 0 : k === 2 ? ss(0.1, 0.38, u) : 1;
    const base = k === 3 ? ss(0.1, 0.4, u) : 0;
    core.visible = made < 0.002;
    board.visible = !core.visible;
    board.position.y = lerp(0.025, 0.3, made);
    board.scale.set(lerp((2 * H) / BW, 1, made) * lerp(1, 3.1 / BW, base), lerp(0.05 / 0.07, 1, made), lerp((2 * H) / BD, 1, made) * lerp(1, 3.1 / BD, base));
    board.material.color.set(TONE.wafer).lerp(_d.set(C.mask), made);

    // ----- chips set down on it, the answer passed along them; then drawn together into one -----
    const live = k === 2 ? ss(0.86, 0.96, u) : 0;
    const heads = [(time % BEAT) * 16, ...st.pulses.map((t) => (st.now - t) * 16)];
    chips.forEach((ch, i) => {
      const down = k < 2 ? 0 : k === 2 ? ss(0.32 + 0.24 * (ch.n / N), 0.46 + 0.24 * (ch.n / N), u) : 1;
      const gone = k === 3 ? ss(0.02 + 0.1 * (1 - ch.far), 0.16 + 0.1 * (1 - ch.far), u) : 0;
      const pull = k === 3 ? 1 - 0.55 * ss(0, 0.2, u) : 1;
      const s = down * (1 - gone);
      // each chip hops as the answer passes through it
      let hop = 0;
      heads.forEach((hd, n) => (hop = Math.max(hop, clamp(1 - Math.abs(hd - ch.n) / 2) * (n ? 1 : live))));
      if (k !== 2) hop = 0;
      const y = 0.335 + (1 - down) * 0.9 + 0.09 * hop;
      place(chipBase, i, ch.x * pull, y + 0.02, ch.z * pull, 0.46 * s, 0.04, 0.46 * s);
      place(chipLid, i, ch.x * pull, y + 0.065, ch.z * pull, 0.32 * s, 0.05, 0.32 * s);
      // its memory shows once the specks have gone in, and lifts out again at stop 3
      const held = k === 2 ? ss(0.66 + 0.2 * (ch.n / N), 0.76 + 0.2 * (ch.n / N), u) : k === 3 ? 1 - ss(0, 0.08, u) : 0;
      place(chipMem, i, ch.x, y + 0.094, ch.z, 0.15 * held, 0.01, 0.15 * held);
      tint(chipBase, i, 0x2c6b58);
      tint(chipLid, i, TONE.chip, 0xffffff, hop);
    });
    st.pulses = st.pulses.filter((t) => (st.now - t) * 16 < N + 3);
    flush(chipBase);
    flush(chipLid);
    flush(chipMem);

    // the one chip grows as the many are drawn in to where it stands
    const grown = k === 3 ? ss(0.04, 0.3, u) : 0;
    big.visible = grown > 0.01;
    big.scale.set(Math.max(grown, 1e-3), 1, Math.max(grown, 1e-3));

    // ----- the memory -----
    // asked to take another model, the printed chip shudders and stays as it is
    const no = clamp(1 - (st.now - st.deny) / 0.7);
    const p3 = k === 3 ? clamp((u - 0.42) / 0.58) : 0;
    specks.forEach((sp, i) => {
      const onWafer = [sp.x, 0.079, sp.z];
      let at = onWafer;
      let size = 1;
      let colA = TONE.mem;
      let colB = TONE.mem;
      let colK = 0;
      if (k === 0) size = 0;
      else if (k === 1) {
        // out of the stacks, loose in the air, then down onto the wafer just behind the printing light
        const out = ss(0.02 + 0.1 * sp.w, 0.18 + 0.1 * sp.w, u);
        const land = ss(sp.sx + 0.04, sp.sx + 0.16, beam);
        at = land > 0 ? mix(sp.q, onWafer, land * land) : mix(sp.s, sp.q, easeOutCubic(out));
        size = ss(0, 0.06, out);
      } else if (k === 2) {
        // up off the wafer, then down into the chip beneath
        const up = ss(0.0 + 0.1 * sp.w, 0.2 + 0.1 * sp.w, u);
        const n = chips[sp.ci].n / N;
        const into = ss(0.56 + 0.2 * n + 0.04 * sp.w, 0.68 + 0.2 * n + 0.04 * sp.w, u);
        at = into > 0 ? mix(sp.v, sp.m, into * into) : mix(onWafer, sp.v, easeOutCubic(up));
        size = 1 - into;
      } else {
        // out of the chips and up into a sheet of numbers, which then comes down onto the one chip
        const b = sp.bit < 0 ? null : bits[sp.bit];
        if (!b) size = 0;
        else {
          const rise = ss(0.03 + 0.2 * b.at, 0.24 + 0.2 * b.at, u);
          const fall = ss(0.12 + 0.5 * b.at, 0.4 + 0.5 * b.at, p3);
          const set = ss(0.85, 1, fall);
          const sheet = [b.x + Math.sin(time * 70 + i) * 0.014 * no, lerp(1.75, 0.425, fall * fall), b.z];
          at = rise < 1 ? mix(sp.m, sheet, easeOutCubic(rise)) : sheet;
          size = ss(0, 0.3, rise);
          colA = b.one ? TONE.mem : 0xf6e7a6;
          colB = b.one ? TONE.memSet : 0x55606c;
          colK = set;
        }
      }
      place(speckMesh, i, at[0], at[1], at[2], 0.074 * size, 0.012, 0.074 * size);
      tint(speckMesh, i, colA, colB, colK);
      if (k === 3 && no > 0) speckMesh.setColorAt(i, _c.lerp(_d.set(C.bad), no * 0.8));
    });
    flush(speckMesh);
  }

  // ---------- the camera: each stop starts where the last one ended ----------
  const WIDE = rig(0, 0.1, 0, 0.55, 0.8, 27);
  const PACKAGE = rig(0, PY - 0.5, 0, 0.9, 0.56, 17);
  const SQUARE = rig(0, 0, 0, 0.18, 1.02, 22.5);
  const BOARD = rig(0, 0.4, 0, -0.4, 0.7, 20);
  const CHIP = rig(0, 0.4, 0, 0.5, 0.8, 14.5);
  const VIEW = [
    (u) => lerpRig({}, WIDE, PACKAGE, ss(0.45, 0.85, u)),
    (u) => lerpRig({}, lerpRig({}, PACKAGE, rig(0, 0, 0, 0.5, 0.82, 27), ss(0, 0.24, u)), SQUARE, ss(0.4, 0.95, u)),
    (u) => lerpRig({}, lerpRig({}, SQUARE, rig(0, 0.4, 0, -0.6, 0.6, 22), ss(0.04, 0.5, u)), BOARD, ss(0.6, 1, u)),
    (u) => lerpRig({}, lerpRig({}, BOARD, rig(0, 0.9, 0, 0.7, 0.5, 18), ss(0.03, 0.42, u)), CHIP, ss(0.48, 1, u)),
  ];

  const _v = (x, y, z) => new THREE.Vector3(x, y, z);
  const TAGS = [
    [
      { at: _v(0, 0.1, R * 0.92), text: `A printed wafer: ${dies.length} dies`, dir: 's', from: 0, to: 0.12 },
      { at: _v(-0.1, PY + 0.06, 0.5), text: 'Two dies, one GPU', dir: 's', from: 0.74 },
      { at: _v(1.06, PY + 0.22, -0.1), text: 'Memory, bought in', dir: 'e', from: 0.88 },
    ],
    [
      { at: _v(0, 0.1, -R * 0.92), text: 'The same wafer, printed with another pattern', dir: 'n', from: 0.22, to: 0.44 },
      { at: _v(H, 0.1, 0), text: 'Wires across the saw lines', dir: 'e', from: 0.62, to: 0.8 },
      { at: _v(0, 0.1, 0), text: 'One chip, memory all through it', dir: 'n', from: 0.88 },
    ],
    [
      { at: _v(0, 1.2, 0), text: 'The memory, on its way into the chips', dir: 'n', from: 0.2, to: 0.56 },
      { at: _v(chips[7].x, 0.5, chips[7].z), text: 'Memory is inside each chip', dir: 'e', from: 0.9 },
    ],
    [
      { at: _v(0, 1.75, 0), text: 'One model’s numbers', dir: 'n', from: 0.3, to: 0.55 },
      { at: _v(0, 0.45, 0), text: 'Now part of the pattern', dir: 'n', from: 0.97 },
    ],
  ];

  return {
    group,
    groundY: 0,
    /** the one die the story has been looking at, for the camera to start from */
    start: () => rig(dies[chosen].x, 0.07, dies[chosen].z, 0.02, 1.32, 3.6),
    /** which of the four, and how far through it */
    set(stop, u) {
      st.stop = stop;
      st.u = u;
    },
    pose: (stop, u) => VIEW[stop](u),
    tags: () => TAGS[st.stop].filter((t) => st.u >= t.from && st.u <= (t.to ?? 2)),
    stats: () => ({ good: dies.length - st.dead.size, total: dies.length, flaws: st.flaws.length, sent: st.sent }),
    /** what a click can land on at this stop */
    targets(stop) {
      const list = stop === 0 ? [dieMesh] : stop === 1 ? [core] : stop === 2 ? [board, chipLid] : [big, speckMesh];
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
        // only once the new pattern is down and the square has been cut out
        if (st.u < 0.64 || st.flaws.length >= MAXF) return null;
        const at = group.worldToLocal(hit.point.clone());
        st.flaws.push({ x: at.x, z: at.z, t: st.now });
      } else if (stop === 2) {
        if (st.u < 0.86) return null;
        st.pulses.push(st.now);
        st.sent++;
      } else {
        if (st.u < 0.9) return null;
        st.deny = st.now;
      }
      return {};
    },
    update(time) {
      st.now = time;
      draw(st.stop, st.u, time);
    },
  };
}
