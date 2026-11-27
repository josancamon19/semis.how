import * as THREE from 'three';
import { C, solid, inkLine, addEdges, canvasTexture, makeCanvas } from './palette.js';
import { span, easeInOutCubic, easeOutCubic, lerp, damp, rng, smoothstep } from '../lib/util.js';

const V3 = THREE.Vector3;
const R = 1.5; // wafer radius: 1 unit = 100 mm
const S = 1024;
const K = S / (2 * R);
const PX = (x) => (x + R) * K;
const WAFER_Y = 0.36;
const UP = new V3(0, 1, 0);

// The light path, in the z = 0 plane: source, mirror, mask, two more mirrors, wafer.
const P = {
  source: new V3(-2.95, 0.95, 0),
  a: new V3(-2.0, 2.3, 0),
  mask: new V3(-0.9, 3.55, 0),
  c: new V3(0.55, 1.9, 0),
  d: new V3(1.6, 2.85, 0),
  wafer: new V3(1.15, WAFER_Y + 0.02, 0),
};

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

  // ----- wafer on its stage -----
  // the wafer stage: a dark slab the wafer glides over
  const base = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 4.6), solid(0x343a41, { roughness: 0.55, metalness: 0.2 }));
  base.position.set(1.15, 0.07, 0);
  base.receiveShadow = true;
  addEdges(base, edge);
  const bench = new THREE.Group();
  group.add(bench);
  bench.add(base);

  const waferG = new THREE.Group();
  const chuck = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 0.18, 72), solid(0x565f67, { roughness: 0.6 }));
  chuck.position.y = -0.11;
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
  waferG.add(chuck, disc, face, rimLine);
  waferG.position.set(P.wafer.x, WAFER_Y, 0);
  bench.add(waferG);

  // exposure field: the patch of wafer being printed right now
  const field = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.31), new THREE.MeshBasicMaterial({ color: C.euv, transparent: true, opacity: 0.6, depthWrite: false }));
  field.rotation.x = -Math.PI / 2;
  field.position.set(P.wafer.x, WAFER_Y + 0.03, 0);
  bench.add(field);

  // ----- the scanner, drawn as an optical bench -----
  const machine = new THREE.Group();
  bench.add(machine);
  const mirrorMat = solid(0xdfe6ea, { metalness: 1, roughness: 0.1 });
  const mountMat = solid(0x565f67, { roughness: 0.6 });
  // The optics hang in open space: each part carries its own small mount, and nothing
  // stands behind them, so the beam is read against the page.
  const mountOn = (at, n, len = 0.26) => {
    const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, len, 12), mountMat);
    stub.quaternion.setFromUnitVectors(UP, n);
    stub.position.copy(at).addScaledVector(n, -(0.08 + len / 2));
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.34), mountMat);
    block.quaternion.copy(stub.quaternion);
    block.position.copy(at).addScaledVector(n, -(0.08 + len + 0.1));
    block.castShadow = true;
    addEdges(block, edge);
    machine.add(stub, block);
  };

  function mirror(at, from, to, r) {
    const n = new V3().subVectors(from, at).normalize().add(new V3().subVectors(to, at).normalize()).normalize();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.08, 48), [mountMat, mirrorMat, mountMat]);
    m.quaternion.setFromUnitVectors(UP, n);
    m.position.copy(at).addScaledVector(n, -0.04);
    m.castShadow = true;
    addEdges(m, edge, 40);
    machine.add(m);
    mountOn(at, n);
    return m;
  }
  mirror(P.a, P.source, P.mask, 0.5);
  mirror(P.c, P.mask, P.d, 0.44);
  mirror(P.d, P.c, P.wafer, 0.4);

  // the mask: a mirror with the pattern on it, hung face down
  const maskPattern = (() => {
    const [mc, mx] = makeCanvas(256, 256);
    mx.fillStyle = '#272338';
    mx.fillRect(0, 0, 256, 256);
    drawDie(mx, { x: -R + 128 / K, z: -R + 128 / K, w: 250 / K, d: 250 / K }, 3);
    return canvasTexture(mc);
  })();
  const maskMat = solid(0x2f3340, { roughness: 0.3, metalness: 0.4 });
  const mask = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 1.15), [maskMat, maskMat, maskMat, solid(0xffffff, { map: maskPattern, roughness: 0.3 }), maskMat, maskMat]);
  mask.position.set(P.mask.x, P.mask.y + 0.035, 0);
  mask.castShadow = true;
  addEdges(mask, edge);
  const maskStage = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.2, 1.5), mountMat);
  maskStage.position.set(P.mask.x, P.mask.y + 0.17, 0);
  maskStage.castShadow = true;
  addEdges(maskStage, edge);
  machine.add(mask, maskStage);

  // the source: tin droplets, a laser, and a collector dish behind the flash
  const axis = new V3().subVectors(P.a, P.source).normalize();
  const dishPts = [];
  for (let i = 0; i <= 10; i++) {
    const r = 0.1 + (i / 10) * 0.5;
    dishPts.push(new THREE.Vector2(r, r * r * 1.1));
  }
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 40), solid(0xdfe6ea, { metalness: 1, roughness: 0.14, side: THREE.DoubleSide }));
  dish.quaternion.setFromUnitVectors(UP, axis);
  dish.position.copy(P.source).addScaledVector(axis, -0.26);
  dish.castShadow = true;
  mountOn(P.source.clone().addScaledVector(axis, -0.26), axis, 0.2);
  addEdges(dish, edge, 50);
  machine.add(dish);

  const nozzle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.26), mountMat);
  nozzle.position.set(P.source.x, P.source.y + 1.12, 0);
  addEdges(nozzle, edge);
  // the tin supply line, coming down to the nozzle
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 10), mountMat);
  feed.position.set(P.source.x, P.source.y + 1.72, 0);
  machine.add(nozzle, feed);

  const DROPS = 7;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 10, 8), solid(0xaab2b8, { metalness: 0.9, roughness: 0.25 }), DROPS);
  machine.add(drops);

  const laserBox = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.56, 0.6), mountMat);
  laserBox.position.set(-5.05, P.source.y, 0);
  laserBox.castShadow = true;
  addEdges(laserBox, edge);
  const laserFoot = new THREE.Mesh(new THREE.BoxGeometry(0.5, P.source.y - 0.28, 0.5), mountMat);
  laserFoot.position.set(-5.05, (P.source.y - 0.28) / 2, 0);
  addEdges(laserFoot, edge);
  machine.add(laserBox, laserFoot);

  function beam(p0, p1, r0, r1, color, opacity) {
    const len = p0.distanceTo(p1);
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(r1, r0, len, 24, 1, true),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })
    );
    m.position.lerpVectors(p0, p1, 0.5);
    m.quaternion.setFromUnitVectors(UP, new V3().subVectors(p1, p0).normalize());
    m.raycast = () => {};
    machine.add(m);
    return m;
  }
  const laser = beam(new V3(-4.55, P.source.y, 0), P.source, 0.03, 0.03, 0xff3d68, 0.9);
  const euv = [
    beam(P.source, P.a, 0.03, 0.3, C.euv, 0.5),
    beam(P.a, P.mask, 0.3, 0.24, C.euv, 0.5),
    beam(P.mask, P.c, 0.24, 0.22, C.euv, 0.5),
    beam(P.c, P.d, 0.22, 0.2, C.euv, 0.5),
    beam(P.d, P.wafer, 0.2, 0.07, C.euv, 0.5),
  ];
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshBasicMaterial({ color: 0xcdbfff }));
  flash.position.copy(P.source);
  machine.add(flash);

  // ----- the machine from outside, drawn to scale: one unit is a metre -----
  const exterior = new THREE.Group();
  exterior.visible = false;
  group.add(exterior);
  const pipeBeam = [];
  {
    const white = solid(0xf5f7f7, { roughness: 0.55 });
    const dark = solid(0x3a4047, { roughness: 0.6 });
    const blue = solid(0x2f55c8, { roughness: 0.5 });
    const floor = solid(0xdfe4e6, { roughness: 0.85 });
    const ebox = (w, h, d, x, y, z, mat, withEdges = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      if (withEdges) addEdges(m, edge);
      exterior.add(m);
      return m;
    };
    const Z = -1.2; // the machine's centre line
    // the cleanroom floor, cut away at the front to show the level underneath
    ebox(18.4, 0.3, 5.8, -0.6, -0.15, -1.6, floor);
    ebox(18.4, 0.2, 9.4, -0.6, -4.5, 0.2, floor);
    for (const x of [-9.3, -3.6, 2.4, 8.1]) ebox(0.3, 4.1, 0.3, x, -2.35, 1.05, floor);
    // the machine: light source, main frame with the mask stage on top, wafer handler
    ebox(3.2, 2.9, 3.4, -5.0, 1.45, Z, white);
    ebox(6.6, 3.4, 3.6, 0.0, 1.7, Z, white);
    ebox(3.4, 0.9, 2.4, 0.2, 3.85, Z, white);
    ebox(3.0, 2.6, 3.2, 4.9, 1.3, Z, white);
    ebox(3.2, 0.34, 0.06, -5.0, 0.42, Z + 1.73, blue, false);
    ebox(6.6, 0.34, 0.06, 0.0, 0.42, Z + 1.83, blue, false);
    ebox(3.0, 0.34, 0.06, 4.9, 0.42, Z + 1.63, blue, false);
    ebox(1.5, 1.3, 0.05, -1.6, 2.2, Z + 1.83, dark);
    ebox(1.5, 1.3, 0.05, 1.2, 2.2, Z + 1.83, dark);
    ebox(0.8, 0.8, 0.05, 4.3, 1.6, Z + 1.63, dark);
    ebox(0.8, 0.8, 0.05, 5.5, 1.6, Z + 1.63, dark);
    // downstairs: the laser, its power cabinets, and the pipe that carries the beam up
    ebox(4.2, 1.9, 2.2, -6.6, -3.45, Z, dark);
    ebox(1.4, 2.3, 1.3, -2.9, -3.25, Z, dark);
    ebox(1.4, 2.3, 1.3, -1.1, -3.25, Z, dark);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 2.6, 16), dark);
    pipe.position.set(-5.4, -1.2, Z);
    pipe.castShadow = true;
    exterior.add(pipe);
    // the beam inside the pipe, drawn over everything so it can be followed
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xff3d68, transparent: true, opacity: 0.9, depthTest: false });
    const run = (from, to) => {
      const len = from.distanceTo(to);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 8), beamMat);
      m.position.lerpVectors(from, to, 0.5);
      m.quaternion.setFromUnitVectors(UP, new V3().subVectors(to, from).normalize());
      m.renderOrder = 8;
      m.raycast = () => {};
      exterior.add(m);
      pipeBeam.push(m);
    };
    run(new V3(-6.6, -2.5, Z), new V3(-5.4, -2.5, Z));
    run(new V3(-5.4, -2.5, Z), new V3(-5.4, 1.5, Z));
    // someone to measure it against
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.08, 4, 12), solid(C.ink, { roughness: 0.7 }));
    body.position.set(2.2, 0.74, 0.75);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), solid(C.ink, { roughness: 0.7 }));
    head.position.set(2.2, 1.63, 0.75);
    body.castShadow = head.castShadow = true;
    exterior.add(body, head);
  }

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
    exterior.visible = false;
    bench.visible = true;
  }

  /** When, in the machine step, the view cuts from the outside of the machine to the inside. */
  const CUT = 0.45;
  const dipAt = (u) => (u < CUT ? 1 - smoothstep(CUT - 0.04, CUT - 0.004, u) : smoothstep(CUT + 0.004, CUT + 0.04, u));

  /** u = 0..1: walk round the machine, see the laser downstairs, then open it up. */
  function setMachine(u) {
    resetCommon();
    view.mode = 'machine';
    const inside = u >= CUT;
    exterior.visible = !inside;
    bench.visible = inside;
    for (const b of pipeBeam) b.visible = u > 0.19;
    machine.visible = true;
    machine.position.y = 0;
    base.visible = chuck.visible = true;
    const n = Math.floor(span(u, 0.84, 1) * 22);
    paintPrint(0, n);
    const cur = bigDies[Math.min(bigDies.length - 1, n)];
    view.target.set(P.wafer.x - cur.x, WAFER_Y, -cur.z);
    view.tilt = 0;
    for (const b of euv) b.visible = inside;
    laser.visible = flash.visible = field.visible = inside;
    readout.mode = 'machine';
    readout.phase = u < 0.2 ? 'size' : u < CUT ? 'laser' : u < 0.66 ? 'light' : u < 0.82 ? 'mirrors' : 'print';
    readout.inside = inside;
  }

  /** p = 0..1 across three passes of the wafer under the light. */
  function setPrint(p) {
    resetCommon();
    view.mode = 'print';
    machine.visible = true;
    machine.position.y = 0;
    base.visible = chuck.visible = true;
    const run = span(p, 0.06, 0.94);
    const N = bigDies.length;
    const passes = 3;
    const done = run >= 1;
    const layer = done ? passes : Math.min(passes - 1, Math.floor(run * passes));
    const u = done ? 0 : run * passes - layer;
    const n = done ? 0 : Math.min(N, Math.floor(u * (N + 1)));
    paintPrint(layer, n);
    const cur = bigDies[Math.min(N - 1, n)];
    view.target.set(P.wafer.x - cur.x, WAFER_Y, -cur.z);
    view.tilt = 0;
    const lit = run > 0 && !done;
    for (const b of euv) b.visible = lit;
    laser.visible = flash.visible = field.visible = lit;
    Object.assign(readout, { mode: 'print', layer: Math.min(passes, layer + 1), shot: Math.min(N, n + 1), shots: N, done });
  }

  /** q = 0..1: tilt the wafer up, scatter dust, compare small dies with big ones, lift one out. */
  function setTest(q) {
    exterior.visible = false;
    bench.visible = true;
    view.mode = 'test';
    const lift = easeInOutCubic(span(q, 0, 0.13));
    machine.position.y = lift * 9;
    machine.visible = lift < 0.999;
    for (const b of euv) b.visible = false;
    laser.visible = flash.visible = field.visible = false;
    base.visible = chuck.visible = lift < 0.5;

    const up = easeInOutCubic(span(q, 0.05, 0.2));
    view.target.set(lerp(P.wafer.x, 0, up), lerp(WAFER_Y, 2.0, up), 0);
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

  function pose(mode, t, out) {
    if (mode === 'machine') {
      if (t < CUT) {
        // outside: first the whole machine, then down to the laser under the floor
        const down = easeInOutCubic(span(t, 0.16, 0.27));
        out.tx = lerp(-0.6, -2.2, down);
        out.ty = lerp(0.3, -1.5, down);
        out.tz = -0.6;
        out.yaw = lerp(0.58, 0.42, down) + t * 0.2;
        out.pitch = lerp(0.2, 0.09, down);
        out.dist = lerp(66, 54, down);
      } else {
        // inside: the light source, then the mirrors, then the whole path
        const toMirrors = easeInOutCubic(span(t, 0.62, 0.7));
        const toAll = easeInOutCubic(span(t, 0.78, 0.86));
        out.tx = lerp(lerp(-3.7, 0.5, toMirrors), -1.6, toAll);
        out.ty = lerp(lerp(1.35, 2.45, toMirrors), 1.9, toAll);
        out.tz = 0;
        out.yaw = lerp(lerp(0.2, 0.3, toMirrors), 0.3, toAll);
        out.pitch = lerp(lerp(0.14, 0.14, toMirrors), 0.2, toAll);
        out.dist = lerp(lerp(19, 18, toMirrors), 33, toAll);
      }
      out.fov = 20;
      return out;
    }
    if (mode === 'print') {
      out.tx = -1.6;
      out.ty = 1.9;
      out.tz = 0;
      out.yaw = 0.3 + (t - 0.5) * 0.14;
      out.pitch = 0.2;
      out.dist = 33;
    } else {
      const up = easeInOutCubic(span(t, 0.03, 0.2));
      out.tx = lerp(-1.6, 0, up);
      out.ty = lerp(1.9, 2.0, up);
      out.tz = 0;
      out.yaw = lerp(0.37, 0, up);
      out.pitch = lerp(0.2, 0.34, up);
      out.dist = lerp(33, 18.5, up);
    }
    out.fov = 20;
    return out;
  }

  // Where the callouts on the bench attach.
  const TAGS = [
    { id: 'tin', text: 'Tin droplets', at: new V3(P.source.x, P.source.y + 1.3, 0), dir: 'n' },
    { id: 'laser', text: 'Laser', at: new V3(-5.05, P.source.y + 0.3, 0), dir: 'n' },
    { id: 'mirrors', text: 'Mirrors', at: new V3(P.c.x + 0.5, P.c.y - 0.1, 0), dir: 'e' },
    { id: 'mask', text: 'Mask', at: new V3(P.mask.x, P.mask.y + 0.3, 0), dir: 'n' },
    { id: 'wafer', text: 'Wafer', at: new V3(P.wafer.x, 0.05, 2.35), dir: 's' },
  ];

  // Callouts on the outside of the machine: where each attaches, and from when.
  const OUTSIDE_TAGS = [
    { id: 'x-person', text: 'A person, for scale', at: new V3(2.2, 1.9, 0.75), dir: 'n', from: 0 },
    { id: 'x-source', text: 'Light is made here', at: new V3(-5.0, 2.95, -1.2), dir: 'n', from: 0.05 },
    { id: 'x-wafers', text: 'Wafers go in and out here', at: new V3(4.9, 2.65, -1.2), dir: 'n', from: 0.05 },
    { id: 'x-laser', text: 'The laser, on the floor below', at: new V3(-6.6, -4.3, 1.4), dir: 's', from: 0.21 },
  ];

  const m4 = new THREE.Matrix4();
  setPrint(0);

  return {
    group,
    groundY: -0.01,
    setPrint,
    setTest,
    setMachine,
    dipAt,
    cut: CUT,
    pose,
    readout,
    tags: TAGS,
    outsideTags: OUTSIDE_TAGS,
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
      for (const b of euv) b.material.opacity = 0.34 + pulse * 0.22;
      for (const b of pipeBeam) b.material.opacity = 0.55 + pulse * 0.4;
      flash.scale.setScalar(0.8 + pulse * 0.7);
      field.material.opacity = 0.35 + pulse * 0.4;
      for (let i = 0; i < DROPS; i++) {
        const f = (time * 1.7 + i / DROPS) % 1;
        m4.makeTranslation(P.source.x, P.source.y + 0.95 - f * 1.5, 0);
        drops.setMatrixAt(i, m4);
      }
      drops.instanceMatrix.needsUpdate = true;
    },
  };
}
