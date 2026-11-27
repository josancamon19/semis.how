import * as THREE from 'three';
import { solid, inkLine, addEdges } from './palette.js';
import { span, easeInOutCubic, easeOutCubic, lerp, rng, clamp } from '../lib/util.js';

const V3 = THREE.Vector3;
const MELT_Y = 1.15;
const SLICES = 10;
const CHUNKS = 54;

// When each part of the process happens, as fractions of the step.
const T = {
  load: [0.0, 0.16],
  melt: [0.16, 0.31],
  seed: [0.31, 0.37],
  pull: [0.37, 0.6],
  lay: [0.6, 0.71],
  slice: [0.71, 0.9],
  face: [0.84, 0.985],
};

/**
 * Making a wafer, the way it is actually done: solid chunks of ultra-pure silicon are
 * loaded into a quartz pot, melted, and a single crystal is pulled slowly out of the
 * melt on a seed. The crystal is then sliced and each slice polished.
 */
export function createIngot() {
  const group = new THREE.Group();
  const edge = inkLine(0.5);
  const rand = rng(41);

  // ----- the pot: quartz crucible in a graphite holder, ringed by heaters -----
  const pot = new THREE.Group();
  const lathe = (pts, mat) => {
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 56), mat);
    m.castShadow = m.receiveShadow = true;
    addEdges(m, edge, 40);
    pot.add(m);
    return m;
  };
  lathe(
    [
      [0.001, -0.14],
      [1.0, -0.12],
      [1.42, 0.24],
      [1.52, 0.7],
      [1.52, 1.3],
      [1.43, 1.3],
      [1.43, 0.72],
      [1.33, 0.3],
      [0.96, 0.0],
      [0.001, -0.02],
    ],
    solid(0x3a3f45, { roughness: 0.85 })
  );
  lathe(
    [
      [0.001, 0.0],
      [0.9, 0.02],
      [1.27, 0.32],
      [1.37, 0.72],
      [1.37, 1.5],
      [1.29, 1.5],
      [1.29, 0.74],
      [1.19, 0.38],
      [0.86, 0.11],
      [0.001, 0.09],
    ],
    solid(0xf3f7f9, { roughness: 0.2, transparent: true, opacity: 0.6 })
  );

  const heaterMat = new THREE.MeshStandardMaterial({ color: 0x40454b, roughness: 0.7, emissive: 0xf05a00, emissiveIntensity: 0 });
  for (const y of [0.2, 0.62, 1.04]) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.055, 10, 64), heaterMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = y;
    pot.add(coil);
  }

  const meltMat = new THREE.MeshBasicMaterial({ color: 0xff9a2e });
  const melt = new THREE.Mesh(new THREE.CircleGeometry(1.29, 56), meltMat);
  melt.rotation.x = -Math.PI / 2;
  pot.add(melt);
  const meltCold = new THREE.Color(0x5a1408);
  const meltHot = new THREE.Color(0xffa23a);
  group.add(pot);

  // ----- the feedstock: solid chunks of ultra-pure silicon -----
  const chunkMat = new THREE.MeshStandardMaterial({ color: 0xaab3bb, metalness: 0.75, roughness: 0.38, flatShading: true, emissive: 0xff5a1f, emissiveIntensity: 0 });
  const chunks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.17, 0), chunkMat, CHUNKS);
  chunks.castShadow = true;
  chunks.frustumCulled = false;
  const chunkData = Array.from({ length: CHUNKS }, (_, i) => {
    const layer = Math.floor(i / 9);
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * (0.55 + Math.min(layer, 4) * 0.13);
    return {
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      y: 0.24 + layer * 0.2 + rand() * 0.06,
      s: new V3(0.7 + rand() * 0.7, 0.6 + rand() * 0.6, 0.7 + rand() * 0.7),
      q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rand() * 6, rand() * 6, rand() * 6)),
      t0: T.load[0] + 0.01 + (i / CHUNKS) * (T.load[1] - T.load[0] - 0.05),
    };
  });
  group.add(chunks);

  // ----- the crystal, modelled seed-end up -----
  const clip = new THREE.Plane(new V3(0, 1, 0), -MELT_Y);
  const siMat = solid(0x9ba5ad, { metalness: 0.85, roughness: 0.28, clippingPlanes: [clip] });
  const softEdge = inkLine(0.4);
  softEdge.clippingPlanes = [clip];
  const crystal = new THREE.Group();
  const cyl = (rt, rb, h, y) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 56), siMat);
    m.position.y = y + h / 2;
    m.castShadow = true;
    crystal.add(m);
    return m;
  };
  const SLAB = 0.4; // the part of the body that becomes slices
  const body = cyl(0.72, 0.72, 3.0 - SLAB, SLAB);
  const shoulder = cyl(0.06, 0.72, 0.5, 3.0);
  addEdges(body, softEdge, 40);
  addEdges(shoulder, softEdge, 40);
  cyl(0.05, 0.05, 1.5, 3.5); // the seed and the rod that holds it
  const slices = [];
  const sliceH = SLAB / SLICES;
  for (let k = 0; k < SLICES; k++) {
    const m = cyl(0.72, 0.72, sliceH * 0.86, k * sliceH + sliceH * 0.07);
    addEdges(m, edge, 40);
    slices.push({ mesh: m, y: m.position.y });
  }
  group.add(crystal);

  // ----- the finished wafer -----
  const waferShape = new THREE.Shape();
  {
    const notch = 0.05;
    waferShape.absarc(0, 0, 0.72, -Math.PI / 2 + notch, Math.PI * 1.5 - notch, false);
    waferShape.lineTo(0, -0.72 + 0.045);
    waferShape.closePath();
  }
  const waferGeo = new THREE.ExtrudeGeometry(waferShape, { depth: 0.022, bevelEnabled: false, curveSegments: 72 });
  waferGeo.translate(0, 0, -0.011);
  waferGeo.rotateX(-Math.PI / 2); // face normal along +y
  const waferMat = solid(0xe3e8ec, { metalness: 0.55, roughness: 0.6 });
  const wafer = new THREE.Mesh(waferGeo, waferMat);
  wafer.castShadow = true;
  {
    const ring = [];
    for (let i = 0; i <= 96; i++) {
      const a = -Math.PI / 2 + 0.05 + (i / 96) * (Math.PI * 2 - 0.1);
      ring.push(new V3(Math.cos(a) * 0.72, 0.012, -Math.sin(a) * 0.72));
    }
    ring.push(new V3(0, 0.012, 0.72 - 0.045));
    wafer.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring), inkLine(0.75)));
  }
  wafer.visible = false;
  group.add(wafer);

  const UP = new V3(0, 1, 0);
  const qAxisX = new THREE.Quaternion().setFromUnitVectors(UP, new V3(1, 0, 0));
  const qFace = new THREE.Quaternion();
  const dir = new V3();
  const from = new V3();
  const to = new V3(0.2, 1.75, 0.6);
  const m4 = new THREE.Matrix4();
  const pos = new V3();
  const scl = new V3();
  const cam = { yaw: 0.5, pitch: 0.24 };
  const readout = { stage: 'load', temp: 20 };

  function set(t) {
    const m = easeInOutCubic(span(t, ...T.melt)); // melting
    const s = easeInOutCubic(span(t, ...T.seed)); // seed coming down
    const a = easeInOutCubic(span(t, ...T.pull)); // pulling
    const b = easeInOutCubic(span(t, ...T.lay)); // laying it down
    const c = span(t, ...T.slice); // slicing

    // 1. chunks drop in, then soften and sink as the heaters come on
    chunks.visible = m < 0.995;
    if (chunks.visible) {
      for (let i = 0; i < CHUNKS; i++) {
        const d = chunkData[i];
        const fall = clamp((t - d.t0) / 0.045);
        const drop = 1 - fall * fall; // accelerates like something falling
        const sink = m * (d.y - 0.2) * 0.85;
        pos.set(d.x, d.y + drop * 4.2 - sink, d.z);
        const k = t < d.t0 ? 0.0001 : 1 - m * 0.97;
        m4.compose(pos, d.q, scl.copy(d.s).multiplyScalar(k));
        chunks.setMatrixAt(i, m4);
      }
      chunks.instanceMatrix.needsUpdate = true;
      chunkMat.emissiveIntensity = m * 1.6;
    }
    heaterMat.emissiveIntensity = Math.max(0, span(t, T.melt[0] - 0.02, T.melt[0] + 0.05) - b) * 1.15;

    // 2. the melt rises as the chunks give way, then falls as the crystal takes it up
    const level = lerp(0.3, MELT_Y, m) - 0.42 * a;
    melt.visible = m > 0.04;
    melt.position.y = level;
    melt.scale.setScalar(lerp(0.72, 1, clamp((level - 0.3) / 0.5)));
    meltMat.color.copy(meltCold).lerp(meltHot, m);

    pot.position.y = -3.2 * b;
    pot.scale.setScalar(Math.max(0.001, 1 - b));
    pot.visible = b < 0.999;

    // 3 and 4. the seed touches the surface; the crystal follows it out, turning
    clip.constant = -level + 12 * b;
    const growing = t >= T.pull[0];
    body.visible = shoulder.visible = growing;
    for (const sl of slices) sl.mesh.visible = growing;
    crystal.visible = t > T.seed[0];
    crystal.rotation.set(0, a * 9, 0);
    if (b > 0) crystal.rotation.set(0, 0, (Math.PI / 2) * b);
    const back = easeInOutCubic(span(c, 0.62, 1));
    const yPull = level - 3.5 * (1 - a) + (1 - s) * 1.5;
    crystal.position.set(lerp(0, 0.6, b) - back * 1.6, lerp(yPull, 1.75, b) + back * 0.25, -back * 1.4);
    crystal.scale.setScalar(1 - back * 0.3);

    // 5. slices come off the end
    slices.forEach((sl, k) => {
      const k0 = k * 0.045;
      const go = easeOutCubic(span(c, k0, k0 + 0.32));
      sl.mesh.position.y = sl.y - go * (1.0 + (SLICES - 1 - k) * 0.2);
      if (k === 0 && c > 0.56) sl.mesh.visible = false;
    });

    // 6. one slice turns to face the viewer and is polished to a mirror
    const h = easeInOutCubic(span(t, ...T.face));
    wafer.visible = c > 0.56;
    if (wafer.visible) {
      from.set(0, slices[0].y - (1.0 + (SLICES - 1) * 0.2), 0);
      crystal.updateMatrixWorld(true);
      crystal.localToWorld(from);
      group.worldToLocal(from);
      wafer.position.lerpVectors(from, to, h);
      dir.set(Math.cos(cam.pitch) * Math.sin(cam.yaw), Math.sin(cam.pitch) + 0.25, Math.cos(cam.pitch) * Math.cos(cam.yaw)).normalize();
      qFace.setFromUnitVectors(UP, dir);
      wafer.quaternion.slerpQuaternions(qAxisX, qFace, h);
      wafer.scale.setScalar(1 + h * 1.25);
      const shine = easeInOutCubic(span(t, 0.9, 0.99));
      waferMat.roughness = lerp(0.6, 0.14, shine);
      waferMat.metalness = lerp(0.55, 0.85, shine);
    }

    readout.stage =
      t < T.melt[0] ? 'load' : t < T.seed[0] ? 'melt' : t < T.pull[0] ? 'seed' : t < T.lay[0] ? 'pull' : t < T.slice[0] ? 'lay' : t < 0.9 ? 'slice' : 'polish';
    readout.temp = Math.round(lerp(20, 1420, easeOutCubic(span(t, T.melt[0], T.melt[1] - 0.02))) / 10) * 10;
  }

  function pose(t, out) {
    const b = easeInOutCubic(span(t, ...T.lay));
    const h = easeInOutCubic(span(t, T.face[0] + 0.02, T.face[1]));
    out.tx = 0;
    out.ty = lerp(2.3, 1.75, b);
    out.tz = 0;
    out.yaw = cam.yaw + (t - 0.5) * 0.16;
    out.pitch = lerp(0.32, cam.pitch, span(t, T.seed[0], T.pull[0] + 0.05));
    out.dist = lerp(27, 25, b) - h * 2;
    out.fov = 20;
    return out;
  }

  set(0);
  return { group, groundY: -0.16, set, pose, readout, update() {} };
}
