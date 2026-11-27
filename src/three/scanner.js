import * as THREE from 'three';
import { C, solid, inkLine, addEdges, canvasTexture, makeCanvas } from './palette.js';
import { span, easeInOutCubic, lerp, clamp } from '../lib/util.js';
import { tracePath, beamUniforms, beamMesh, glowTexture, glowSprite, addMirror } from './light.js';

const V3 = THREE.Vector3;
const UP = new V3(0, 1, 0);
const v = (x, y, z = 0) => new V3(x, y, z);

// ---------------------------------------------------------------------------------
// The light path, in metres, in the machine's centre plane (z = 0). It is laid out
// the way the real thing is: a source vessel low at one end, mirrors that shape the
// beam, the mask at the top, six projection mirrors, the wafer at the bottom.
// Every mirror is a true reflection: its face is worked out from where the light
// comes from and where it goes next.
// ---------------------------------------------------------------------------------
const D = v(0.811, 0.585).normalize(); // axis of the source vessel
const N = v(-D.y, D.x); // across it: the line the tin droplets travel
const B0 = v(-5.25, 1.1); // back of the vessel
const along = (k) => B0.clone().addScaledVector(D, k);
const S = along(0.75); // where the laser meets the tin
const IF = along(2.62); // the light leaves the vessel through a pinhole here
const MASK = v(-0.3, 3.72);
const F3 = v(-1.15, 1.75);
const M1 = (() => {
  const d = MASK.clone().sub(F3).normalize();
  return MASK.clone().add(v(d.x, -d.y).multiplyScalar(1.7));
})();
const WAFER = v(2.02, 0.93);

const PATH = [
  { id: 'C', at: along(0.45), beam: 0.55 },
  { id: 'IF', at: IF, beam: 0.04 },
  { id: 'F1', at: IF.clone().addScaledVector(D, 1.25), r: 0.4, faceted: true },
  { id: 'F2', at: v(-2.6, 2.2), r: 0.34, faceted: true },
  { id: 'F3', at: F3, r: 0.32 },
  { id: 'R', at: MASK, beam: 0.12, face: v(0, -1) },
  { id: 'M1', at: M1, r: 0.22 },
  { id: 'M2', at: v(0.8, 3.25), r: 0.2 },
  { id: 'M3', at: v(1.0, 2.35), r: 0.18 },
  { id: 'M4', at: v(1.62, 3.2), r: 0.22 },
  { id: 'M5', at: v(1.25, 1.25), r: 0.12 },
  { id: 'M6', at: v(2.02, 2.0), r: 0.36 },
  { id: 'W', at: WAFER, beam: 0.03, face: v(0, 1) },
];
tracePath(PATH);
const at = (id) => PATH.find((p) => p.id === id).at;

const FLOOR_IN = v(B0.x - D.x * (B0.y / D.y), 0); // where the laser comes up through the floor
const SUB_Y = -3.0; // height of the laser's beam on the floor below
const LASER_OUT = v(-2.4, SUB_Y);

// When each part of the step begins, as a fraction of its scroll.
const T = { laser: 0.12, open: 0.26, light: 0.38, mirrors: 0.53, print: 0.69, end: 0.83 };

// ---------- textures ----------

function tileTexture() {
  const [cv, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#e4e9eb';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#c6ced2';
  for (let x = 14; x < 128; x += 20) for (let y = 14; y < 128; y += 20) ctx.fillRect(x, y, 5, 5);
  ctx.strokeStyle = '#98a3a9';
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 0, 128, 128);
  return canvasTexture(cv, { repeat: true });
}

function ventTexture() {
  const [cv, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#3b4148';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#272c31';
  for (let y = 16; y < 78; y += 9) ctx.fillRect(14, y, 100, 4);
  ctx.fillStyle = '#7a848c';
  ctx.fillRect(98, 92, 14, 22);
  ctx.strokeStyle = '#23272b';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 125, 125);
  return canvasTexture(cv, { repeat: true });
}

function facetTexture() {
  const [cv, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e6edf1';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#7f929e';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 21) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  for (let j = 0; j <= 256; j += 12) {
    ctx.beginPath();
    ctx.moveTo(0, j);
    ctx.lineTo(256, j);
    ctx.stroke();
  }
  return canvasTexture(cv);
}

function patternTexture(dark) {
  // a mask or a printed wafer: a grid of identical dies
  const [cv, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = dark ? '#1f2230' : '#c9d1d6';
  ctx.fillRect(0, 0, 128, 128);
  for (let x = 6; x < 124; x += 20) {
    for (let y = 6; y < 124; y += 23) {
      ctx.fillStyle = dark ? '#6a4fb0' : '#7e69c6';
      ctx.fillRect(x, y, 17, 20);
      ctx.fillStyle = dark ? '#c7b5ee' : '#3a2970';
      ctx.fillRect(x + 3, y + 3, 5, 6);
      ctx.fillRect(x + 10, y + 3, 5, 6);
      ctx.fillRect(x + 3, y + 12, 12, 2);
    }
  }
  return canvasTexture(cv);
}

/**
 * An EUV lithography machine with the laser that drives it on the floor below.
 * It starts closed. Then the covers lift off and the light can be followed from
 * the tin droplets to the wafer.
 */
export function createScanner() {
  const group = new THREE.Group();
  const edge = inkLine(0.45);
  const softEdge = inkLine(0.26);
  const paleEdge = inkLine(0.3, 0xe8eef2);

  const mat = {
    white: solid(0xf6f8f8, { roughness: 0.5 }),
    frame: solid(0x4d565f, { roughness: 0.6, metalness: 0.3 }),
    dark: solid(0x2c3137, { roughness: 0.6, metalness: 0.2 }),
    wall: solid(0x343c45, { roughness: 0.78, metalness: 0.15 }),
    chamber: solid(0x66717c, { roughness: 0.6, metalness: 0.35 }),
    vessel: solid(0x424b55, { roughness: 0.55, metalness: 0.45, side: THREE.DoubleSide }),
    steel: solid(0xc8cfd4, { roughness: 0.32, metalness: 0.8 }),
    mirror: solid(0xeef4f7, { roughness: 0.07, metalness: 1, side: THREE.DoubleSide }),
    mount: solid(0x6a747d, { roughness: 0.5, metalness: 0.4 }),
    copper: solid(C.copper, { roughness: 0.4, metalness: 0.6 }),
    blue: solid(0x2f55c8, { roughness: 0.5 }),
    hose: solid(0x4f6f9a, { roughness: 0.5, metalness: 0.3 }),
    amber: solid(0xe9a53a, { roughness: 0.4 }),
    granite: solid(0x70777f, { roughness: 0.85 }),
    ink: solid(C.ink, { roughness: 0.7 }),
    slab: solid(0xd9dfe2, { roughness: 0.85 }),
    glass: solid(0x1d2228, { roughness: 0.2, metalness: 0.5 }),
  };

  function add(parent, geo, material, pos, o = {}) {
    const m = new THREE.Mesh(geo, material);
    if (pos) m.position.copy(pos);
    m.castShadow = o.shadow !== false;
    m.receiveShadow = true;
    if (o.edges !== false) addEdges(m, o.edge || edge, o.angle || 30);
    parent.add(m);
    return m;
  }
  const box = (parent, w, h, d, x, y, z, material, o) => add(parent, new THREE.BoxGeometry(w, h, d), material, v(x, y, z), o);
  const rod = (parent, a, b, r, material, o = {}) => {
    const len = a.distanceTo(b);
    const m = add(parent, new THREE.CylinderGeometry(r, r, len, o.sides || 14), material, null, { edges: false, ...o });
    m.position.lerpVectors(a, b, 0.5);
    m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
    return m;
  };
  const pipe = (parent, pts, r, material) => {
    for (let i = 0; i < pts.length - 1; i++) rod(parent, pts[i], pts[i + 1], r, material);
    for (let i = 1; i < pts.length - 1; i++) add(parent, new THREE.SphereGeometry(r * 1.06, 12, 10), material, pts[i], { edges: false });
  };
  const hose = (parent, pts, r, material) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, r, 8), material);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  // ================= the building: the cleanroom floor, and the floor below it =================
  {
    const tile = tileTexture();
    tile.repeat.set(27, 9);
    const top = solid(0xffffff, { map: tile, roughness: 0.85 });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.3, 5.6), [mat.slab, mat.slab, top, mat.slab, mat.slab, mat.slab]);
    slab.position.set(-0.7, -0.15, -0.7);
    slab.receiveShadow = true;
    addEdges(slab, edge);
    group.add(slab);
    box(group, 16.4, 0.2, 9.2, -0.7, -4.6, 0.9, mat.slab);
    for (const x of [-8.6, -3.4, 2.0, 7.2]) box(group, 0.3, 4.2, 0.3, x, -2.4, 1.92, mat.slab);
  }

  // ================= downstairs: the laser =================
  {
    const vent = ventTexture();
    vent.repeat.set(6, 2);
    const face = solid(0xffffff, { map: vent, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.9, 1.5), [mat.dark, mat.dark, mat.dark, mat.dark, face, mat.dark]);
    body.position.set(0.4, -3.55, 0);
    body.castShadow = true;
    addEdges(body, paleEdge);
    group.add(body);
    const vent2 = ventTexture();
    vent2.repeat.set(1, 2);
    const face2 = solid(0xffffff, { map: vent2, roughness: 0.6 });
    for (const x of [4.4, 5.9]) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, 1.3), [mat.dark, mat.dark, mat.dark, mat.dark, face2, mat.dark]);
      cab.position.set(x, -3.4, 0);
      cab.castShadow = true;
      addEdges(cab, paleEdge);
      group.add(cab);
    }
    // the sealed tube that carries the beam along the lower floor and up through the ceiling
    pipe(group, [LASER_OUT, v(FLOOR_IN.x, SUB_Y), v(FLOOR_IN.x, -0.02)], 0.17, mat.frame);
    for (const x of [-3.6, -5.2]) box(group, 0.12, 1.42, 0.12, x, -3.79, 0, mat.frame, { edge: softEdge });
    add(group, new THREE.CylinderGeometry(0.26, 0.26, 0.1, 20), mat.steel, v(FLOOR_IN.x, -0.35, 0), { angle: 40 });
    // chillers and pumps, and the lines that go up to the machine
    for (const [x, z] of [
      [-5.0, -1.7],
      [-3.8, -1.7],
      [7.0, -1.5],
    ]) {
      add(group, new THREE.CylinderGeometry(0.42, 0.42, 1.6, 28), mat.steel, v(x, -3.7, z), { angle: 40 });
      rod(group, v(x, -2.9, z), v(x, -0.3, z), 0.06, mat.hose);
    }
    [-1.2, 0.2, 1.6, 3.0].forEach((x, i) => rod(group, v(x, -2.6, -0.5), v(x, -0.3, -0.5), 0.05, i % 2 ? mat.copper : mat.hose));
  }

  // ================= the machine's frame =================
  const machine = new THREE.Group();
  group.add(machine);
  {
    // base frame on air mounts
    box(machine, 9.2, 0.38, 3.0, 1.3, 0.49, 0, mat.frame);
    for (const x of [-2.9, 1.3, 5.5]) for (const z of [-1.2, 1.2]) add(machine, new THREE.CylinderGeometry(0.2, 0.24, 0.3, 18), mat.dark, v(x, 0.15, z), { angle: 40 });
    // the main body's frame
    for (const x of [-3.18, 2.44]) {
      box(machine, 0.12, 3.62, 0.12, x, 2.49, -1.5, mat.frame, { edge: softEdge });
      box(machine, 0.12, 0.12, 1.2, x, 4.3, -0.9, mat.frame, { edge: softEdge });
    }
    box(machine, 5.74, 0.12, 0.12, -0.37, 4.3, -1.5, mat.frame, { edge: softEdge });
    // the wafer handler's frame
    box(machine, 0.12, 2.94, 0.12, 5.76, 2.15, -1.5, mat.frame, { edge: softEdge });
    box(machine, 3.32, 0.12, 0.12, 4.16, 3.62, -1.5, mat.frame, { edge: softEdge });
    box(machine, 0.12, 0.12, 1.2, 5.76, 3.62, -0.9, mat.frame, { edge: softEdge });
    // the source's cradle and frame
    box(machine, 2.5, 0.22, 2.2, -5.15, 0.11, 0, mat.frame);
    box(machine, 0.16, 0.72, 1.5, -4.5, 0.58, 0, mat.frame, { edge: softEdge });
    box(machine, 0.16, 0.5, 1.5, -5.75, 0.47, 0, mat.frame, { edge: softEdge });
    box(machine, 0.1, 3.3, 0.1, -7.1, 1.65, -1.5, mat.frame, { edge: softEdge });
    box(machine, 3.9, 0.1, 0.1, -5.2, 3.3, -1.5, mat.frame, { edge: softEdge });
    box(machine, 0.1, 0.1, 1.2, -7.1, 3.3, -0.9, mat.frame, { edge: softEdge });
    // the wall the optics hang from: dark, so the light shows against it
    box(machine, 5.6, 3.3, 0.08, -0.35, 2.6, -0.84, mat.wall, { edge: paleEdge });
    // services run down the back of the frame and through the floor, not up to a ceiling
    for (const [x, col, r] of [
      [-2.5, mat.hose, 0.05],
      [-2.3, mat.dark, 0.06],
      [1.9, mat.copper, 0.045],
      [2.1, mat.dark, 0.06],
    ]) {
      hose(machine, [v(x, 4.14, -0.5), v(x, 4.4, -0.9), v(x + 0.05, 3.6, -1.3), v(x + 0.05, 1.6, -1.36), v(x, 0.68, -1.3)], r, col);
    }
  }

  // ================= the source: tin, a laser, and a mirror to gather the flash =================
  const DROPS = 9;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 10, 8), mat.steel, DROPS);
  const glowMap = glowTexture();
  const flash = glowSprite(glowMap, 0xcfc2ff, 1);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  {
    const vessel = new THREE.Group();
    vessel.position.copy(B0);
    vessel.quaternion.setFromUnitVectors(UP, D);
    machine.add(vessel);
    // the chamber, drawn with its front half cut away
    const profile = [
      [0.82, 0.0],
      [0.86, 0.25],
      [0.8, 1.1],
      [0.52, 1.9],
      [0.3, 2.3],
      [0.17, 2.6],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    add(vessel, new THREE.LatheGeometry(profile, 48, Math.PI / 2, Math.PI), mat.vessel, null, { angle: 50, edge: paleEdge });
    add(vessel, new THREE.CylinderGeometry(0.9, 0.9, 0.12, 48), mat.steel, v(0, -0.06, 0), { angle: 40 });
    for (const [y, r] of [
      [0.25, 0.88],
      [1.1, 0.82],
      [1.9, 0.54],
    ]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 40, Math.PI), mat.steel);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = y;
      vessel.add(ring);
    }
    // the collector: a deep mirror with a hole in the middle for the laser
    const dish = [];
    for (let i = 0; i <= 14; i++) {
      const r = 0.1 + (i / 14) * 0.6;
      dish.push(new THREE.Vector2(r, 0.16 + r * r * 0.62));
    }
    add(vessel, new THREE.LatheGeometry(dish, 48), mat.mirror, null, { angle: 60 });
    add(vessel, new THREE.CylinderGeometry(0.72, 0.72, 0.1, 40), mat.mount, v(0, 0.1, 0), { edges: false });

    // the tin: a generator firing droplets across the chamber, and a catcher opposite
    const out = (k) => S.clone().addScaledVector(N, k);
    rod(machine, out(2.0), out(1.25), 0.13, mat.steel, { sides: 20 });
    rod(machine, out(2.12), out(2.0), 0.17, mat.frame, { sides: 20 });
    rod(machine, out(1.25), out(0.97), 0.05, mat.frame);
    add(machine, new THREE.CylinderGeometry(0.12, 0.07, 0.22, 16), mat.frame, out(-0.9), { edges: false }).quaternion.setFromUnitVectors(UP, N);
    drops.frustumCulled = false;
    machine.add(drops);
    flash.position.copy(S);
    core.position.copy(S);
    machine.add(flash, core);
    // the opening the light leaves through
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.04, 8, 28), mat.steel);
    lip.position.copy(IF);
    lip.quaternion.setFromUnitVectors(v(0, 0, 1), D);
    machine.add(lip);
    // tin supply and gas lines
    add(machine, new THREE.CylinderGeometry(0.2, 0.2, 0.9, 20), mat.steel, v(-6.55, 0.67, -0.9), { angle: 40 });
    hose(machine, [v(-6.55, 1.12, -0.9), v(-6.5, 1.9, -0.8), v(-6.2, 2.9, -0.4), out(2.12)], 0.035, mat.copper);
  }

  // ================= mirrors =================
  const facetMat = solid(0xffffff, { map: facetTexture(), roughness: 0.14, metalness: 0.85 });
  for (const p of PATH) {
    if (p.r) addMirror(machine, p, { glass: p.faceted ? facetMat : mat.mirror, back: mat.mount, edge, depth: 0.07, wallZ: -0.8 });
  }

  // ----- the illuminator: mirrors that even the light out and send it up to the mask -----
  {
    const m = mat.chamber;
    const o = { edge: paleEdge };
    box(machine, 2.55, 0.05, 1.1, -1.825, 1.35, -0.25, m, o);
    box(machine, 2.55, 0.05, 1.1, -1.825, 3.78, -0.25, m, o);
    box(machine, 0.05, 0.95, 1.1, -3.1, 1.825, -0.25, m, o);
    box(machine, 0.05, 0.83, 1.1, -3.1, 3.365, -0.25, m, o);
    box(machine, 0.05, 1.35, 0.5, -0.55, 2.025, -0.55, m, o);
    for (const x of [-2.7, -0.95]) box(machine, 0.3, 0.67, 0.3, x, 1.015, -0.3, mat.frame, { edge: softEdge });
    add(machine, new THREE.CylinderGeometry(0.17, 0.17, 0.34, 18), mat.steel, v(-2.5, 3.97, -0.5), { angle: 40 });
  }

  // ----- the mask, on the stage that slides it back and forth -----
  const maskCarrier = new THREE.Group();
  {
    box(machine, 2.9, 0.16, 1.3, MASK.x, 4.12, 0, mat.frame);
    box(machine, 0.14, 0.26, 0.14, -1.5, 3.91, -0.5, mat.frame, { edge: softEdge });
    box(machine, 0.14, 0.44, 0.14, 0.95, 3.82, -0.5, mat.frame, { edge: softEdge });
    for (const dx of [-1.2, 1.2]) box(machine, 0.2, 0.16, 0.2, MASK.x + dx, 4.12, -0.72, mat.frame, { edges: false });
    // the rails it runs on
    for (const z of [-0.36, 0.36]) box(machine, 2.5, 0.05, 0.07, MASK.x, 4.015, z, mat.steel, { edge: softEdge });
    box(maskCarrier, 0.66, 0.23, 0.66, 0, 3.875, 0, mat.steel);
    const side = solid(0x23262f, { roughness: 0.3, metalness: 0.4 });
    const maskMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), [side, side, side, solid(0xffffff, { map: patternTexture(true), roughness: 0.3 }), side, side]);
    maskMesh.position.set(0, 3.74, 0);
    addEdges(maskMesh, paleEdge);
    maskCarrier.add(maskMesh);
    maskCarrier.position.x = MASK.x;
    machine.add(maskCarrier);
  }

  // ----- the projection optics: six mirrors in one housing -----
  {
    const m = mat.chamber;
    const o = { edge: paleEdge };
    box(machine, 1.85, 0.05, 1.1, 0.875, 1.0, -0.25, m, o);
    box(machine, 0.21, 0.05, 1.1, 2.345, 1.0, -0.25, m, o);
    box(machine, 2.0, 0.05, 1.1, 1.45, 3.6, -0.25, m, o);
    box(machine, 0.05, 1.75, 0.5, -0.05, 1.875, -0.55, m, o);
    box(machine, 0.05, 2.6, 1.1, 2.45, 2.3, -0.25, m, o);
    add(machine, new THREE.CylinderGeometry(0.17, 0.17, 0.34, 18), mat.steel, v(1.9, 3.79, -0.5), { angle: 40 });
  }

  // ----- the wafer stage: two tables, one printing while the other is measured -----
  const tableA = new THREE.Group();
  {
    box(machine, 4.4, 0.14, 2.4, 2.2, 0.75, 0, mat.granite);
    const waferTop = solid(0xffffff, { map: patternTexture(false), roughness: 0.35, metalness: 0.3 });
    const table = (parent, x, z) => {
      box(parent, 0.52, 0.1, 0.52, x, 0.87, z, mat.steel);
      const wafer = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 40), [mat.steel, waferTop, mat.steel]);
      wafer.position.set(x, 0.926, z);
      parent.add(wafer);
    };
    table(tableA, 0, 0);
    tableA.position.x = WAFER.x;
    machine.add(tableA);
    table(machine, 3.3, 0.1);
    box(machine, 0.5, 0.36, 0.5, 3.3, 1.5, 0.1, mat.frame, { edge: softEdge }); // the sensor that maps the waiting wafer
    rod(machine, v(3.3, 1.68, 0.1), v(3.3, 3.56, 0.1), 0.04, mat.mount);
  }

  // ----- the handler: wafers arrive in sealed boxes and a robot carries them in -----
  {
    add(machine, new THREE.CylinderGeometry(0.18, 0.2, 0.5, 18), mat.steel, v(4.55, 0.93, 0.25), { angle: 40 });
    box(machine, 0.85, 0.06, 0.14, 4.2, 1.21, 0.5, mat.steel).rotation.y = 0.75;
    box(machine, 0.7, 0.05, 0.12, 3.9, 1.26, 0.95, mat.steel).rotation.y = -0.5;
    box(machine, 1.9, 0.08, 0.55, 4.75, 1.0, 1.25, mat.frame);
    for (const x of [4.3, 5.2]) {
      box(machine, 0.44, 0.38, 0.44, x, 1.23, 1.25, mat.amber);
      box(machine, 0.3, 0.05, 0.3, x, 1.445, 1.25, mat.frame, { edges: false });
    }
    box(machine, 1.0, 2.5, 0.8, 5.15, 1.93, -1.0, mat.dark, { edge: paleEdge });
    box(machine, 1.0, 2.5, 0.8, 3.95, 1.93, -1.0, mat.dark, { edge: paleEdge });
  }

  // ================= the light =================
  // the laser's beam: drawn over everything, so it can be followed through its tube
  const laserMat = new THREE.MeshBasicMaterial({ color: 0xff3d68, transparent: true, opacity: 0.95, depthTest: false });
  const laserPts = [LASER_OUT, v(FLOOR_IN.x, SUB_Y), FLOOR_IN, S];
  const laserRuns = [];
  for (let i = 0; i < laserPts.length - 1; i++) {
    const a = laserPts[i];
    const b = laserPts[i + 1];
    const len = a.distanceTo(b);
    const geo = new THREE.CylinderGeometry(0.035, 0.035, len, 8);
    geo.translate(0, len / 2, 0);
    const m = new THREE.Mesh(geo, laserMat);
    m.position.copy(a);
    m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
    m.renderOrder = 8;
    m.raycast = () => {};
    group.add(m);
    laserRuns.push({ m, len });
  }
  const laserTotal = laserRuns.reduce((sum, r) => sum + r.len, 0);

  // the EUV beam, one stretch at a time, each growing from where the last one ended
  const beamU = beamUniforms();
  const lens = PATH.slice(0, -1).map((p, i) => p.at.distanceTo(PATH[i + 1].at));
  const afterVessel = lens.slice(1).reduce((a, b) => a + b, 0);
  let ran = 0;
  const beams = PATH.slice(0, -1).map((p, i) => {
    const q = PATH[i + 1];
    const m = beamMesh(p, q, beamU);
    m.visible = false;
    machine.add(m);
    // the first stretch lights up with the plasma; the rest follow at one steady speed
    let t0 = T.light + 0.03;
    let t1 = T.light + 0.09;
    if (i > 0) {
      t0 = T.mirrors + 0.185 * (ran / afterVessel);
      ran += lens[i];
      t1 = T.mirrors + 0.185 * (ran / afterVessel);
    }
    // a soft spot of light where this stretch lands
    const hit = glowSprite(glowMap, 0xb9a8ff, Math.max(0.2, q.beam * 2.1));
    hit.position.copy(q.at).addScaledVector(q.face || p.at.clone().sub(q.at).normalize(), 0.03);
    hit.visible = false;
    if (q.id !== 'IF') machine.add(hit);
    return { m, t0, t1, hit };
  });

  // ================= the covers =================
  const covers = [];
  const coverGroup = () => {
    const g = new THREE.Group();
    machine.add(g);
    return g;
  };
  /** A wall of panels along x. */
  const panels = (g, x0, x1, y0, y1, z, n) => {
    const w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) box(g, w - 0.014, y1 - y0, 0.06, x0 + w * (i + 0.5), (y0 + y1) / 2, z, mat.white, { edge: softEdge });
  };
  const FZ = 1.6;
  const SECTIONS = [
    { x0: -7.2, x1: -3.3, top: 3.4, n: 3 },
    { x0: -3.24, x1: 2.5, top: 4.36, n: 5 },
    { x0: 2.54, x1: 5.84, top: 3.7, n: 3 },
  ];
  const fronts = SECTIONS.map(({ x0, x1, top, n }) => {
    const g = coverGroup();
    panels(g, x0, x1, 0.02, top, FZ, n);
    box(g, x1 - x0, 0.3, 0.02, (x0 + x1) / 2, 0.42, FZ + 0.04, mat.blue, { edges: false });
    const w = (x1 - x0) / n;
    // windows, handles and a row of vents
    for (let i = 0; i < n; i++) {
      const cx = x0 + w * (i + 0.5);
      if (n === 5 ? i === 1 || i === 3 : i === 1) box(g, w * 0.62, top * 0.26, 0.02, cx, top * 0.56, FZ + 0.04, mat.glass, { edge: softEdge });
      else box(g, 0.05, 0.42, 0.05, cx + w * 0.36, top * 0.5, FZ + 0.05, mat.steel, { edges: false });
      for (let k = 0; k < 4; k++) box(g, w * 0.5, 0.025, 0.012, cx, top - 0.3 - k * 0.07, FZ + 0.035, mat.mount, { edges: false, shadow: false });
    }
    return g;
  });
  const tops = SECTIONS.map(({ x0, x1, top, n }) => {
    const g = coverGroup();
    const w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) box(g, w - 0.014, 0.06, FZ * 2 + 0.06, x0 + w * (i + 0.5), top, 0, mat.white, { edge: softEdge });
    return g;
  });
  const backs = SECTIONS.map(({ x0, x1, top, n }) => {
    const g = coverGroup();
    panels(g, x0, x1, 0.02, top, -FZ, n);
    return g;
  });
  const ends = [
    [-7.2, 0.02, 3.4],
    [5.84, 0.02, 3.7],
    [-3.27, 3.43, 4.36],
    [2.52, 3.73, 4.36],
  ].map(([x, y0, y1]) => {
    const g = coverGroup();
    box(g, 0.06, y1 - y0, FZ * 2, x, (y0 + y1) / 2, 0, mat.white, { edge: softEdge });
    return g;
  });
  // the front comes off first, so the inside is seen as early as it can be
  covers.push(...fronts, ...tops, ...ends, ...backs);

  // ================= the room: a desk, a light tower, and someone to measure it against =================
  {
    box(group, 0.7, 0.95, 0.5, 6.75, 0.475, 0.9, mat.white);
    const screen = box(group, 0.56, 0.36, 0.04, 6.75, 1.22, 0.86, mat.glass, { edge: softEdge });
    screen.rotation.x = -0.25;
    rod(group, v(7.02, 0.95, 0.72), v(7.02, 1.55, 0.72), 0.02, mat.frame);
    [0xd8452e, 0xe9a53a, 0x1f9d6b].forEach((hex, i) =>
      add(group, new THREE.CylinderGeometry(0.045, 0.045, 0.09, 14), solid(hex, { roughness: 0.4, emissive: hex, emissiveIntensity: i === 2 ? 0.7 : 0.1 }), v(7.02, 1.78 - i * 0.1, 0.72), { edges: false })
    );
    const p = new THREE.Group();
    for (const dx of [-0.09, 0.09]) add(p, new THREE.CylinderGeometry(0.07, 0.07, 0.84, 10), mat.ink, v(dx, 0.42, 0), { edges: false });
    add(p, new THREE.CapsuleGeometry(0.17, 0.42, 4, 12), mat.ink, v(0, 1.18, 0), { edges: false });
    add(p, new THREE.SphereGeometry(0.12, 14, 10), mat.ink, v(0, 1.64, 0), { edges: false });
    p.position.set(6.15, 0, 1.45);
    group.add(p);
  }

  // ================= what the step shows, and where the camera stands =================
  const readout = { phase: 'size' };
  const state = { scan: 0 };

  function set(u) {
    // the covers lift off one after another
    const lift = span(u, T.open, T.open + 0.115);
    covers.forEach((g, i) => {
      const k = easeInOutCubic(clamp(lift * 1.72 - i * 0.055));
      g.position.y = k * 11;
      g.visible = k < 0.985;
    });
    // the laser's beam runs from the floor below up to the tin
    let reach = span(u, T.laser + 0.02, T.laser + 0.115) * laserTotal;
    for (const r of laserRuns) {
      const f = clamp(reach / r.len);
      r.m.visible = f > 0.001;
      r.m.scale.y = Math.max(0.001, f);
      reach -= r.len;
    }
    flash.visible = core.visible = u > T.laser + 0.115;
    for (const b of beams) {
      const f = span(u, b.t0, b.t1);
      b.m.visible = f > 0.001;
      b.m.scale.y = Math.max(0.001, f);
      b.hit.visible = f > 0.98;
    }
    state.scan = span(u, T.print + 0.01, T.print + 0.05);
    readout.phase = u < T.laser ? 'size' : u < T.open ? 'laser' : u < T.light ? 'open' : u < T.mirrors ? 'light' : u < T.print ? 'mirrors' : u < T.end ? 'print' : 'end';
  }

  // camera positions, and the moments between which the camera travels
  // `tx` leaves room for the text beside the picture; `nx` centres the subject on a narrow screen
  const VIEW = {
    wide: { tx: -0.9, nx: -0.7, ty: 0.3, tz: 0, yaw: 0.52, pitch: 0.2, dist: 62 },
    sub: { tx: -1.3, nx: -0.7, ty: -0.9, tz: 0, yaw: 0.42, pitch: 0.1, dist: 56 },
    open: { tx: -1.65, nx: -0.7, ty: 1.0, tz: 0, yaw: 0.36, pitch: 0.17, dist: 47 },
    light: { tx: -5.5, nx: -4.5, ty: 2.0, tz: 0, yaw: 0.22, pitch: 0.13, dist: 21 },
    mirrors: { tx: -2.0, nx: -0.35, ty: 2.45, tz: 0, yaw: 0.14, pitch: 0.1, dist: 24 },
    print: { tx: 0.35, nx: 1.0, ty: 2.3, tz: 0, yaw: 0.18, pitch: 0.12, dist: 19.5 },
    end: { tx: -1.8, nx: -0.7, ty: 0.6, tz: 0, yaw: 0.44, pitch: 0.18, dist: 50 },
  };
  const KEYS = [
    [0, 'wide'],
    [0.1, 'wide'],
    [0.17, 'sub'],
    [0.245, 'sub'],
    [0.31, 'open'],
    [0.37, 'open'],
    [0.43, 'light'],
    [0.52, 'light'],
    [0.585, 'mirrors'],
    [0.68, 'mirrors'],
    [0.735, 'print'],
    [0.82, 'print'],
    [0.89, 'end'],
    [1, 'end'],
  ];
  function pose(u, out, narrow = false) {
    let i = 0;
    while (i < KEYS.length - 2 && u > KEYS[i + 1][0]) i++;
    const a = VIEW[KEYS[i][1]];
    const b = VIEW[KEYS[i + 1][1]];
    const k = easeInOutCubic(span(u, KEYS[i][0], KEYS[i + 1][0]));
    for (const key of ['ty', 'tz', 'yaw', 'pitch', 'dist']) out[key] = lerp(a[key], b[key], k);
    out.tx = narrow ? lerp(a.nx, b.nx, k) : lerp(a.tx, b.tx, k);
    // on a narrow screen the text sits over the lower half, so the picture rides higher
    if (narrow) out.ty -= out.dist * 0.055;
    out.fov = 20;
    return out;
  }

  // labels, and the stretch of the step each is shown for
  const TAGS = [
    { id: 'person', text: 'A person, for scale', at: v(6.15, 1.95, 1.45), dir: 'n', from: 0, to: 0.11 },
    { id: 'laser', text: 'The laser, from Trumpf', at: v(0.4, -2.45, 0.75), dir: 'n', from: 0.13, to: T.open },
    { id: 'tube', text: 'Its beam, in a sealed tube', at: v(FLOOR_IN.x + 0.25, -1.5, 0.2), dir: 'e', from: 0.17, to: T.open },
    { id: 'boxes', text: 'Wafers arrive in sealed boxes', at: v(4.75, 1.5, 1.25), dir: 'n', from: 0.33, to: T.light },
    { id: 'tin', text: 'Tin droplets', at: S.clone().addScaledVector(N, 2.14), dir: 'n', from: 0.41, to: T.mirrors },
    { id: 'collector', text: 'A mirror gathers the flash', at: along(0.1).addScaledVector(N, -0.86), dir: 's', from: 0.45, to: T.mirrors },
    { id: 'facets', text: 'Faceted mirrors even the light out', at: v(-2.2, 3.82, 0), dir: 'n', from: 0.56, to: T.print },
    { id: 'mask', text: 'The mask, carrying the pattern', at: v(MASK.x, 4.22, 0), dir: 'n', from: 0.61, to: T.end },
    { id: 'zeiss', text: 'Six mirrors, from Zeiss', at: v(1.5, 3.64, 0.3), dir: 'n', from: 0.65, to: T.print + 0.02 },
    { id: 'wafer', text: 'The wafer', at: v(WAFER.x - 0.3, 0.84, 0.3), dir: 's', from: 0.72, to: T.end },
  ];

  const m4 = new THREE.Matrix4();
  set(0);

  return {
    group,
    groundY: -4.51,
    set,
    pose,
    readout,
    points: { S, IF, MASK, WAFER, at },
    tagsAt: (u) => TAGS.filter((t) => u >= t.from && u < t.to),
    update(time) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 24);
      beamU.uOpacity.value = 0.62 + pulse * 0.2;
      laserMat.opacity = 0.6 + pulse * 0.35;
      flash.scale.setScalar(0.75 + pulse * 0.45);
      for (const b of beams) b.hit.material.opacity = 0.5 + pulse * 0.3;
      // droplets cross the chamber from the generator to the catcher
      for (let i = 0; i < DROPS; i++) {
        const f = (time * 1.4 + i / DROPS) % 1;
        const k = 0.95 - f * 1.8;
        m4.makeTranslation(S.x + N.x * k, S.y + N.y * k, 0);
        drops.setMatrixAt(i, m4);
      }
      drops.instanceMatrix.needsUpdate = true;
      // mask and wafer slide past each other, the wafer a quarter as far
      const sway = Math.sin(time * 2.4) * state.scan;
      maskCarrier.position.x = MASK.x + sway * 0.14;
      tableA.position.x = WAFER.x - sway * 0.035;
    },
  };
}
