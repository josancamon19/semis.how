import * as THREE from 'three';
import { C, solid, inkLine, addEdges, canvasTexture, makeCanvas } from './palette.js';
import { span, easeInOutCubic, easeOutCubic, lerp, damp, rng } from '../lib/util.js';
import { tracePath, beamUniforms, beamMesh, glowTexture, glowSprite, addMirror } from './light.js';

const V3 = THREE.Vector3;
const R = 1.5; // wafer radius: 1 unit = 100 mm
const S = 1024;
const K = S / (2 * R);
const PX = (x) => (x + R) * K;
const WAFER_Y = 0.62;

// The far end of the lithography machine, in the z = 0 plane: light arrives from the
// source, is turned up onto the mask, and two mirrors bring it down onto the wafer.
// A diagram: the real path has more mirrors, and the wafer is drawn far too large.
const SPOT = new V3(1.15, WAFER_Y + 0.02, 0); // where the light lands
const PATH = tracePath([
  { id: 'in', at: new V3(-8.8, 6.65, 0), beam: 0.3 },
  { id: 'feed', at: new V3(-5.2, 2.3, 0), r: 0.72 },
  { id: 'mask', at: new V3(-3.1, 5.1, 0), beam: 0.42, face: new V3(0, -1, 0) },
  { id: 'm5', at: new V3(-1.0, 2.3, 0), r: 0.52 },
  { id: 'm6', at: new V3(1.15, 4.3, 0), r: 1.2 },
  { id: 'wafer', at: SPOT, beam: 0.16, face: new V3(0, 1, 0) },
]);
const MASK = PATH[2].at;

function gridDies(w, d) {
  const out = [];
  const nx = Math.ceil((2 * R) / w);
  const nz = Math.ceil((2 * R) / d);
  for (let iz = 0; iz < nz; iz++) {
    const row = [];
    for (let ix = 0; ix < nx; ix++) {
      const x = (ix - nx / 2 + 0.5) * w;
      const z = (iz - nz / 2 + 0.5) * d;
      if (Math.hypot(Math.abs(x) + w / 2, Math.abs(z) + d / 2) <= 1.46) row.push({ x, z, w, d });
    }
    if (iz % 2) row.reverse(); // the stage snakes back and forth
    out.push(...row);
  }
  return out;
}

function drawBase(ctx) {
  ctx.clearRect(0, 0, S, S);
  const g = ctx.createRadialGradient(S * 0.4, S * 0.35, 40, S / 2, S / 2, S / 2);
  g.addColorStop(0, '#d9dfe3');
  g.addColorStop(1, '#b3bcc3');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eef1f0';
  ctx.beginPath();
  ctx.moveTo(S / 2 - 12, S);
  ctx.lineTo(S / 2 + 12, S);
  ctx.lineTo(S / 2, S - 20);
  ctx.closePath();
  ctx.fill();
}

function drawDie(ctx, die, level) {
  const x = PX(die.x - die.w / 2) + 1.5;
  const y = PX(die.z - die.d / 2) + 1.5;
  const w = die.w * K - 3;
  const h = die.d * K - 3;
  if (level <= 0) return;
  if (level === 1) {
    // first layers: transistors
    ctx.fillStyle = '#c3b8ec';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(91,61,245,0.45)';
    ctx.lineWidth = 1;
    for (let i = 6; i < w; i += 6) {
      ctx.beginPath();
      ctx.moveTo(x + i, y);
      ctx.lineTo(x + i, y + h);
      ctx.stroke();
    }
  } else if (level === 2) {
    // then copper wiring above them
    ctx.fillStyle = '#8571cc';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#e0a467';
    ctx.lineWidth = 1.5;
    for (let j = 5; j < h; j += 7) {
      ctx.beginPath();
      ctx.moveTo(x + 3, y + j);
      ctx.lineTo(x + w - 3, y + j);
      ctx.stroke();
    }
  } else {
    // finished pattern: a tiny floorplan
    ctx.fillStyle = '#272338';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#1b7a72';
    ctx.fillRect(x + w * 0.14, y + 2, w * 0.8, h * 0.08);
    ctx.fillRect(x + w * 0.14, y + h * 0.92 - 2, w * 0.8, h * 0.08);
    ctx.fillStyle = '#a8832f';
    ctx.fillRect(x + 2, y + 2, w * 0.1, h - 4);
    ctx.fillStyle = '#6a4fb0';
    for (const [cx, cy] of [
      [0.15, 0.12],
      [0.58, 0.12],
      [0.15, 0.56],
      [0.58, 0.56],
    ]) {
      ctx.fillRect(x + w * cx, y + h * cy, w * 0.36, h * 0.32);
    }
    ctx.fillStyle = '#a04a74';
    ctx.fillRect(x + w * 0.15, y + h * 0.46, w * 0.79, h * 0.08);
  }
}

function magnetTexture() {
  const [cv, ctx] = makeCanvas(64, 64);
  ctx.fillStyle = '#3d444b';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#4a525a';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillRect(32, 32, 32, 32);
  ctx.strokeStyle = '#2d3339';
  ctx.lineWidth = 2;
  for (const [x, y] of [[0, 0], [32, 0], [0, 32], [32, 32]]) ctx.strokeRect(x, y, 32, 32);
  return canvasTexture(cv, { repeat: true });
}

/**
 * The fab, reduced to its two ideas: light prints the pattern one layer at a time,
 * and not every printed die works.
 */
export function createFab() {
  const group = new THREE.Group();
  const edge = inkLine(0.5);
  const rand = rng(77);

  const bigDies = gridDies(0.27, 0.31);
  const smallDies = gridDies(0.1, 0.1);
  const defects = [];
  while (defects.length < 26) {
    const x = (rand() * 2 - 1) * 1.38;
    const z = (rand() * 2 - 1) * 1.38;
    if (Math.hypot(x, z) < 1.36) defects.push({ x, z });
  }
  const hit = (die, n) => {
    for (let i = 0; i < n; i++) {
      const f = defects[i];
      if (Math.abs(f.x - die.x) <= die.w / 2 && Math.abs(f.z - die.z) <= die.d / 2) return true;
    }
    return false;
  };

  const softEdge = inkLine(0.28);
  const paleEdge = inkLine(0.3, 0xe8eef2);
  const mat = {
    wall: solid(0x343c45, { roughness: 0.78, metalness: 0.15 }),
    lip: solid(0x66717c, { roughness: 0.6, metalness: 0.35 }),
    frame: solid(0x4d565f, { roughness: 0.6, metalness: 0.3 }),
    mount: solid(0x6a747d, { roughness: 0.5, metalness: 0.4 }),
    steel: solid(0xc8cfd4, { roughness: 0.32, metalness: 0.8 }),
    mirror: solid(0xeef4f7, { roughness: 0.07, metalness: 1, side: THREE.DoubleSide }),
    table: solid(0x59626b, { roughness: 0.5, metalness: 0.35 }),
  };
  const box = (parent, w, h, d, x, y, z, material, o = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = o.shadow !== false;
    m.receiveShadow = true;
    if (o.edges !== false) addEdges(m, o.edge || edge);
    parent.add(m);
    return m;
  };

  // ----- the wafer stage -----
  const bench = new THREE.Group();
  group.add(bench);
  // the plate the wafer table floats over: a field of magnets
  const magnets = magnetTexture();
  magnets.repeat.set(12, 12);
  const plateSide = solid(0x343a41, { roughness: 0.55, metalness: 0.2 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.14, 6.8), [plateSide, plateSide, solid(0xffffff, { map: magnets, roughness: 0.6, metalness: 0.2 }), plateSide, plateSide, plateSide]);
  base.position.set(SPOT.x, 0.07, 0);
  base.receiveShadow = true;
  addEdges(base, edge);
  bench.add(base);

  const waferG = new THREE.Group();
  // the table carries the wafer under the light, floating a hair above the plate
  const table = new THREE.Group();
  box(table, 3.4, 0.3, 3.4, 0, -0.27, 0, mat.table);
  // mirrors along two of its edges: the machine measures where the table is off these
  box(table, 3.4, 0.22, 0.06, 0, -0.27, 1.73, mat.mirror, { edge: softEdge });
  box(table, 0.06, 0.22, 3.4, 1.73, -0.27, 0, mat.mirror, { edge: softEdge });
  for (const [x, z] of [
    [-1.45, -1.45],
    [1.45, -1.45],
    [-1.45, 1.45],
    [1.45, 1.45],
  ]) {
    const sensor = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 20), mat.steel);
    sensor.position.set(x, -0.09, z);
    table.add(sensor);
  }
  const chuck = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 0.1, 72), mat.mount);
  chuck.position.y = -0.07;
  chuck.castShadow = true;
  addEdges(chuck, edge, 40);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.03, 96), solid(0xb9c2c9, { metalness: 0.9, roughness: 0.25 }));
  disc.castShadow = true;
  const [cv, ctx] = makeCanvas(S, S);
  const tex = canvasTexture(cv);
  const faceGeo = new THREE.CircleGeometry(R, 96);
  faceGeo.rotateX(-Math.PI / 2);
  const face = new THREE.Mesh(faceGeo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.4, metalness: 0.25 }));
  face.position.y = 0.017;
  face.receiveShadow = true;
  const rimLine = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(Array.from({ length: 96 }, (_, i) => new V3(Math.sin((i / 96) * Math.PI * 2) * R, 0.018, Math.cos((i / 96) * Math.PI * 2) * R))),
    inkLine(0.7)
  );
  waferG.add(table, chuck, disc, face, rimLine);
  waferG.position.set(SPOT.x, WAFER_Y, 0);
  bench.add(waferG);

  // exposure field: the patch of wafer being printed right now
  const field = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.31), new THREE.MeshBasicMaterial({ color: C.euv, transparent: true, opacity: 0.6, depthWrite: false }));
  field.rotation.x = -Math.PI / 2;
  field.position.set(SPOT.x, WAFER_Y + 0.03, 0);
  bench.add(field);
  const glowMap = glowTexture();
  const spot = glowSprite(glowMap, 0xb9a8ff, 1.1);
  spot.position.set(SPOT.x, WAFER_Y + 0.08, 0);
  bench.add(spot);

  // ----- the far end of the machine: the mask, the last mirrors, and the wall they hang from -----
  const machine = new THREE.Group();
  bench.add(machine);
  const WZ = -1.75;
  // dark, so the light shows against it
  box(machine, 13, 5.45, 0.12, -3.5, 4.275, WZ - 0.06, mat.wall, { edge: paleEdge, shadow: false });
  // it stands on a plinth to one side and reaches out over the stage
  box(machine, 7.6, 1.55, 0.7, -6.2, 0.775, -1.6, mat.frame);
  // shallow rims round each group of mirrors
  const rim = { edge: paleEdge, shadow: false };
  box(machine, 4.7, 0.1, 0.5, 0.45, 1.6, -1.5, mat.lip, rim);
  box(machine, 4.7, 0.1, 0.5, 0.45, 5.95, -1.5, mat.lip, rim);
  box(machine, 0.1, 4.45, 0.5, -1.9, 3.775, -1.5, mat.lip, rim);
  box(machine, 0.1, 4.45, 0.5, 2.8, 3.775, -1.5, mat.lip, rim);
  box(machine, 2.2, 0.1, 0.5, -5.2, 1.6, -1.5, mat.lip, rim);
  box(machine, 0.1, 1.9, 0.5, -6.3, 2.5, -1.5, mat.lip, rim);
  box(machine, 0.1, 1.9, 0.5, -4.1, 2.5, -1.5, mat.lip, rim);
  for (const p of PATH) {
    if (p.r) addMirror(machine, p, { glass: mat.mirror, back: mat.mount, edge, depth: 0.16, wallZ: WZ });
  }

  // the mask: a mirror with the pattern on it, hung face down on the stage that slides it
  const maskCarrier = new THREE.Group();
  box(machine, 3.6, 0.2, 1.7, MASK.x, 5.82, 0, mat.frame);
  for (const x of [-4.5, -1.7]) box(machine, 0.3, 0.2, 0.96, x, 5.82, -1.33, mat.frame, { edges: false });
  for (const z of [-0.5, 0.5]) box(machine, 3.2, 0.06, 0.1, MASK.x, 5.69, z, mat.steel, { edge: softEdge });
  box(maskCarrier, 1.9, 0.46, 1.9, 0, 5.43, 0, mat.steel);
  const maskPattern = (() => {
    const [mc, mx] = makeCanvas(256, 256);
    mx.fillStyle = '#272338';
    mx.fillRect(0, 0, 256, 256);
    drawDie(mx, { x: -R + 128 / K, z: -R + 128 / K, w: 250 / K, d: 250 / K }, 3);
    return canvasTexture(mc);
  })();
  const maskSide = solid(0x2f3340, { roughness: 0.3, metalness: 0.4 });
  const mask = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 1.5), [maskSide, maskSide, maskSide, solid(0xffffff, { map: maskPattern, roughness: 0.3 }), maskSide, maskSide]);
  mask.position.set(0, MASK.y + 0.035, 0);
  mask.castShadow = true;
  addEdges(mask, edge);
  maskCarrier.add(mask);
  maskCarrier.position.x = MASK.x;
  machine.add(maskCarrier);

  // the light
  const beamU = beamUniforms();
  const beams = PATH.slice(0, -1).map((p, i) => {
    const m = beamMesh(p, PATH[i + 1], beamU, 0.9);
    machine.add(m);
    return m;
  });
  // everything up here that throws a shadow: it stops doing so once it is lifted away
  const casters = [];
  machine.traverse((o) => {
    if (o.isMesh && o.castShadow) casters.push(o);
  });
  let shadowsOn = true;
  const setShadows = (on) => {
    if (on === shadowsOn) return;
    shadowsOn = on;
    for (const c of casters) c.castShadow = on;
  };
  const hits = PATH.slice(1, -1).map((p) => {
    const s = glowSprite(glowMap, 0xb9a8ff, Math.max(0.5, p.beam * 2.1));
    s.position.copy(p.at).addScaledVector(p.face, 0.06);
    machine.add(s);
    return s;
  });

  // ----- one good die, lifted out after test -----
  const dieTex = (() => {
    const [dc, dx] = makeCanvas(256, 294);
    drawDie(dx, { x: -R + 128 / K, z: -R + 147 / K, w: 252 / K, d: 290 / K }, 3);
    return canvasTexture(dc);
  })();
  const dieSide = solid(C.siliconDark, { roughness: 0.4 });
  const dieOut = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.03, 0.31), [dieSide, dieSide, solid(0xffffff, { map: dieTex, roughness: 0.45 }), dieSide, dieSide, dieSide]);
  dieOut.castShadow = true;
  addEdges(dieOut, inkLine(0.8));
  dieOut.visible = false;
  waferG.add(dieOut);

  // ----- state -----
  const view = { mode: 'print', key: '', target: new V3(), tilt: 0 };
  const readout = { mode: 'print', layer: 1, shot: 0, shots: bigDies.length, small: null, big: null, phase: 0, dust: 0 };
  const goodDie = (() => {
    // a working die near the middle of the wafer
    const ok = bigDies.filter((d) => !hit(d, defects.length));
    ok.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
    return ok[0];
  })();

  function paintPrint(layer, n) {
    const key = `p${layer}:${n}`;
    if (view.key === key) return;
    view.key = key;
    drawBase(ctx);
    bigDies.forEach((d, i) => drawDie(ctx, d, layer + (i < n ? 1 : 0)));
    tex.needsUpdate = true;
  }

  function paintTest(mix, dust, picked) {
    const m = Math.round(mix * 12) / 12;
    const key = `t${m}:${dust}:${picked ? 1 : 0}`;
    if (view.key === key) return;
    view.key = key;
    drawBase(ctx);
    const map = (dies, alpha) => {
      if (alpha <= 0) return;
      ctx.globalAlpha = alpha;
      for (const d of dies) {
        const bad = hit(d, dust);
        ctx.fillStyle = bad ? '#d8452e' : '#8fd3b6';
        ctx.fillRect(PX(d.x - d.w / 2) + 1, PX(d.z - d.d / 2) + 1, d.w * K - 2, d.d * K - 2);
      }
      ctx.globalAlpha = 1;
    };
    map(smallDies, 1 - m);
    map(bigDies, m);
    if (picked) {
      ctx.fillStyle = '#eef1f0';
      ctx.fillRect(PX(goodDie.x - goodDie.w / 2), PX(goodDie.z - goodDie.d / 2), goodDie.w * K, goodDie.d * K);
    }
    for (let i = 0; i < dust; i++) {
      const f = defects[i];
      ctx.fillStyle = '#14171a';
      ctx.beginPath();
      ctx.arc(PX(f.x), PX(f.z), 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,23,26,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(PX(f.x), PX(f.z), 14, 0, Math.PI * 2);
      ctx.stroke();
    }
    tex.needsUpdate = true;
  }

  const yieldOf = (dies, dust) => Math.round((100 * dies.filter((d) => !hit(d, dust)).length) / dies.length);

  function resetCommon() {
    dieOut.visible = false;
  }

  /** p = 0..1 across three passes of the wafer under the light. */
  function setPrint(p) {
    resetCommon();
    view.mode = 'print';
    machine.visible = true;
    machine.position.y = 0;
    setShadows(true);
    base.visible = chuck.visible = table.visible = true;
    const run = span(p, 0.06, 0.94);
    const N = bigDies.length;
    const passes = 3;
    const done = run >= 1;
    const layer = done ? passes : Math.min(passes - 1, Math.floor(run * passes));
    const u = done ? 0 : run * passes - layer;
    const n = done ? 0 : Math.min(N, Math.floor(u * (N + 1)));
    paintPrint(layer, n);
    const cur = bigDies[Math.min(N - 1, n)];
    view.target.set(SPOT.x - cur.x, WAFER_Y, -cur.z);
    view.tilt = 0;
    const lit = run > 0 && !done;
    for (const b of beams) b.visible = lit;
    for (const h of hits) h.visible = lit;
    field.visible = spot.visible = lit;
    view.lit = lit;
    Object.assign(readout, { mode: 'print', layer: Math.min(passes, layer + 1), shot: Math.min(N, n + 1), shots: N, done });
  }

  /** q = 0..1: tilt the wafer up, scatter dust, compare small dies with big ones, lift one out. */
  function setTest(q) {
    view.mode = 'test';
    const lift = easeInOutCubic(span(q, 0, 0.13));
    machine.position.y = lift * 14;
    machine.visible = lift < 0.7;
    setShadows(false);
    for (const b of beams) b.visible = false;
    for (const h of hits) h.visible = false;
    field.visible = spot.visible = false;
    view.lit = false;
    base.visible = chuck.visible = table.visible = lift < 0.5;

    const up = easeInOutCubic(span(q, 0.05, 0.2));
    view.target.set(lerp(SPOT.x, 0, up), lerp(WAFER_Y, 2.0, up), 0);
    view.tilt = up * 1.2;

    const dust = Math.round(span(q, 0.2, 0.4) * defects.length);
    const mix = easeInOutCubic(span(q, 0.5, 0.62));
    const pick = span(q, 0.8, 0.97);
    if (q < 0.19) {
      paintPrint(3, 0);
    } else {
      paintTest(mix, dust, pick > 0);
    }
    dieOut.visible = pick > 0;
    if (dieOut.visible) {
      const e = easeOutCubic(pick);
      dieOut.position.set(goodDie.x, 0.04 + e * 1.15, goodDie.z);
      dieOut.scale.setScalar(1 + e * 2.3);
      dieOut.rotation.y = e * 0.5;
    }
    Object.assign(readout, {
      mode: 'test',
      dust,
      dustAll: defects.length,
      phase: q < 0.2 ? 0 : mix < 0.5 ? 1 : 2,
      small: yieldOf(smallDies, dust),
      big: yieldOf(bigDies, dust),
      smallCount: smallDies.length,
      bigCount: bigDies.length,
      picked: pick > 0.2,
    });
  }

  // where the camera stands while the wafer is printed
  // (`nx` is the same view centred, for a narrow screen with no text beside it)
  const VIEW = { tx: -2.2, nx: -1.2, ty: 2.6, yaw: 0.3, pitch: 0.34, dist: 38 };
  function pose(mode, t, out, narrow = false) {
    const x0 = narrow ? VIEW.nx : VIEW.tx;
    if (mode === 'print') {
      out.tx = x0;
      out.ty = VIEW.ty;
      out.tz = 0;
      out.yaw = VIEW.yaw + (t - 0.5) * 0.14;
      out.pitch = VIEW.pitch;
      out.dist = VIEW.dist;
    } else {
      const up = easeInOutCubic(span(t, 0.03, 0.2));
      out.tx = lerp(x0, 0, up);
      out.ty = lerp(VIEW.ty, 2.0, up);
      out.tz = 0;
      out.yaw = lerp(VIEW.yaw + 0.07, 0, up);
      out.pitch = lerp(VIEW.pitch, 0.34, up);
      out.dist = lerp(VIEW.dist, 18.5, up);
    }
    out.fov = 20;
    return out;
  }

  // Where the labels attach.
  const TAGS = [
    { id: 'mask', text: 'Mask, carrying the pattern', at: new V3(MASK.x, 6.0, 0), dir: 'n' },
    { id: 'mirrors', text: 'Mirrors, from Zeiss', at: new V3(2.5, 4.3, 0), dir: 'e' },
    { id: 'wafer', text: 'Wafer, stepping under the light', at: new V3(SPOT.x, 0.2, 3.5), dir: 's' },
  ];

  setPrint(0);

  return {
    group,
    groundY: -0.01,
    setPrint,
    setTest,
    pose,
    readout,
    tags: TAGS,
    get mode() {
      return view.mode;
    },
    update(time, dt) {
      const k = view.mode === 'test' ? 30 : 9;
      waferG.position.x = damp(waferG.position.x, view.target.x, k, dt);
      waferG.position.y = damp(waferG.position.y, view.target.y, 30, dt);
      waferG.position.z = damp(waferG.position.z, view.target.z, k, dt);
      waferG.rotation.x = view.tilt;
      const pulse = 0.5 + 0.5 * Math.sin(time * 26);
      beamU.uOpacity.value = 0.6 + pulse * 0.2;
      field.material.opacity = 0.35 + pulse * 0.4;
      spot.material.opacity = 0.45 + pulse * 0.35;
      for (const h of hits) h.material.opacity = 0.45 + pulse * 0.3;
      // the mask slides as each die is printed
      maskCarrier.position.x = MASK.x + (view.lit ? Math.sin(time * 2.6) * 0.3 : 0);
    },
  };
}
