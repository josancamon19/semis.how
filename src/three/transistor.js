import * as THREE from 'three';
import { C, solid, inkLine, addEdges } from './palette.js';
import { damp } from '../lib/util.js';

const V3 = THREE.Vector3;
const _w = new V3();
const _p = {};

/** A "U" cross-section in the z-y plane, extruded along x and centred on x = 0. */
export function uShape(outerHalf, top, innerHalf, innerTop, bottom, length) {
  const s = new THREE.Shape();
  s.moveTo(-outerHalf, bottom);
  s.lineTo(-innerHalf, bottom);
  s.lineTo(-innerHalf, innerTop);
  s.lineTo(innerHalf, innerTop);
  s.lineTo(innerHalf, bottom);
  s.lineTo(outerHalf, bottom);
  s.lineTo(outerHalf, top);
  s.lineTo(-outerHalf, top);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: length, bevelEnabled: false });
  geo.translate(0, 0, -length / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

/**
 * One fin transistor: the switch every chip is made of.
 * The gate wraps the channel on three sides, as on the 4NP process.
 *
 * On its own it stands on a small slab of silicon. Inside the larger pattern (see
 * pattern.js) it is one crossing among many: there the slab is left out and the fin
 * runs on to its neighbours. Every part is tagged with the printed layer it belongs to.
 */
export function createTransistor({ finLength = 4.4, slab = true } = {}) {
  const group = new THREE.Group();
  const edge = inkLine(0.55);
  const types = {};
  const pickables = [];
  const parts = [];
  const type = (id) => (types[id] ||= { id, mats: [], glow: 0, target: 0, anchor: new V3() });

  function add(typeId, geo, material, pos, layer) {
    const mesh = new THREE.Mesh(geo, material);
    if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.layer = layer;
    parts.push(mesh);
    addEdges(mesh, edge);
    group.add(mesh);
    if (typeId) {
      mesh.userData.type = typeId;
      pickables.push(mesh);
      if (!type(typeId).mats.includes(material)) type(typeId).mats.push(material);
    }
    return mesh;
  }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // bulk silicon and the oxide that isolates neighbouring fins
  if (slab) {
    add(null, box(5.6, 0.7, 3.6), solid(C.silicon), [0, 0.35, 0], 'base');
    add(null, box(5.6, 0.45, 3.6), solid(C.oxide, { roughness: 0.5 }), [0, 0.925, 0], 'base');
  }

  // channel: a thin fin of silicon
  const finMat = solid(0x8fa3b5, { roughness: 0.5 });
  add('channel', box(finLength, 1.25, 0.34), finMat, [0, 1.325, 0], 'fin');
  type('channel').anchor.set(2.2, 1.7, 0.17);

  // insulator, then the two metals of the gate, nested around the fin
  const insMat = solid(C.hafnium, { roughness: 0.5 });
  add('insulator', uShape(0.25, 2.03, 0.17, 1.95, 1.15, 1.1), insMat, null, 'gate');
  type('insulator').anchor.set(0.55, 1.62, 0.21);

  const tinMat = solid(C.tin, { metalness: 0.5, roughness: 0.4 });
  const wMat = solid(C.tungsten, { metalness: 0.5, roughness: 0.45 });
  add('gate', uShape(0.32, 2.1, 0.25, 2.03, 1.15, 1.05), tinMat, null, 'gate');
  add('gate', uShape(1.3, 2.45, 0.32, 2.1, 1.15, 1.0), wMat, null, 'gate');
  type('gate').anchor.set(0.5, 2.0, 0.95);

  // source and drain, grown on the fin either side of the gate
  const sdMat = solid(C.epi, { roughness: 0.55 });
  for (const sx of [-1, 1]) {
    const m = add('sd', box(1.25, 0.8, 0.8), sdMat, [sx * 1.5, 1.72, 0], 'sd');
    m.rotation.x = Math.PI / 4;
  }
  type('sd').anchor.set(1.5, 1.45, 0.42);

  // contacts and copper wiring stacked above
  const plugMat = solid(0x6f7982, { metalness: 0.5, roughness: 0.45 });
  const cuMat = solid(C.copper, { metalness: 0.6, roughness: 0.38 });
  add('wiring', box(0.55, 1.05, 0.55), plugMat, [-1.5, 2.725, 0], 'contact');
  add('wiring', box(0.55, 1.05, 0.55), plugMat, [1.5, 2.725, 0], 'contact');
  add('wiring', box(0.5, 0.8, 0.5), plugMat, [0, 2.85, -0.8], 'contact');
  add('wiring', box(0.7, 0.35, 2.6), cuMat, [-1.5, 3.425, 0.7], 'm1');
  add('wiring', box(0.7, 0.35, 2.6), cuMat, [1.5, 3.425, 0.7], 'm1');
  add('wiring', box(0.7, 0.35, 1.6), cuMat, [0, 3.425, -1.3], 'm1');
  add('wiring', box(0.4, 0.35, 0.4), cuMat, [1.5, 3.775, 1.5], 'm2');
  add('wiring', box(4.6, 0.35, 0.7), cuMat, [0.2, 4.125, 1.5], 'm2');
  type('wiring').anchor.set(2.5, 4.125, 1.15);

  // ---- charge carriers: drawn on top of everything, like a schematic ----
  const path = [
    [-1.5, 3.425, 1.9],
    [-1.5, 3.425, 0],
    [-1.5, 2.2, 0],
    [-1.5, 1.85, 0],
    [-0.58, 1.85, 0], // the gate begins here
    [0.58, 1.85, 0],
    [1.5, 1.85, 0],
    [1.5, 2.2, 0],
    [1.5, 3.425, 0],
    [1.5, 3.425, 1.5],
    [1.5, 4.125, 1.5],
    [2.45, 4.125, 1.5],
  ].map((p) => new V3(...p));
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + path[i].distanceTo(path[i - 1]));
  const total = cum[cum.length - 1];
  const sGate = cum[4] / total;
  const at = (s, out) => {
    const d = s * total;
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const k = (d - cum[i - 1]) / (cum[i] - cum[i - 1]);
    return out.lerpVectors(path[i - 1], path[i], k);
  };

  const N = 34;
  const s = Float32Array.from({ length: N }, (_, i) => i / N);
  const dotGeo = new THREE.SphereGeometry(1, 10, 8);
  const rim = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial({ color: C.ink, depthTest: false }), N);
  const core = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial({ color: C.yellow, depthTest: false }), N);
  rim.renderOrder = 9;
  core.renderOrder = 10;
  rim.raycast = core.raycast = () => {};
  rim.frustumCulled = core.frustumCulled = false;
  group.add(rim, core);

  const state = { on: true, gate: 1 };
  const m4 = new THREE.Matrix4();
  const pos = new V3();
  const quat = new THREE.Quaternion();
  const scl = new V3();
  const order = [];

  function stepCarriers(time, dt) {
    const v = 0.2 * dt;
    if (state.on) {
      for (let i = 0; i < N; i++) s[i] = (s[i] + v) % 1;
    } else {
      // carriers already past the gate drain away; the rest queue up at the closed channel
      order.length = 0;
      for (let i = 0; i < N; i++) {
        if (s[i] >= sGate) {
          s[i] += v;
          if (s[i] >= 1) s[i] -= 1;
        } else order.push(i);
      }
      order.sort((a, b) => s[b] - s[a]);
      order.forEach((i, rank) => {
        s[i] = Math.min(s[i] + v, sGate - 0.004 - rank * 0.013);
        if (s[i] < 0) s[i] = 0;
      });
    }
    for (let i = 0; i < N; i++) {
      at(s[i], pos);
      const held = !state.on && s[i] < sGate;
      if (held) pos.y += Math.sin(time * 9 + i * 1.7) * 0.012;
      m4.compose(pos, quat, scl.setScalar(0.098));
      rim.setMatrixAt(i, m4);
      m4.compose(pos, quat, scl.setScalar(0.068));
      core.setMatrixAt(i, m4);
    }
    rim.instanceMatrix.needsUpdate = true;
    core.instanceMatrix.needsUpdate = true;
  }

  return {
    group,
    groundY: -0.01,
    types,
    pickables,
    parts,
    carriers: [rim, core],
    state,
    setOn(on) {
      state.on = on;
    },
    setHover(typeId) {
      for (const t of Object.values(types)) t.hoverOn = t.id === typeId;
    },
    setSelected(typeId) {
      for (const t of Object.values(types)) t.selectedOn = t.id === typeId;
    },
    anchorOf(typeId, stage) {
      group.localToWorld(_w.copy(types[typeId].anchor));
      stage.project(_w, _p);
      return { x: _p.x, y: _p.y };
    },
    update(time, dt) {
      state.gate = damp(state.gate, state.on ? 1 : 0, 9, dt);
      for (const t of Object.values(types)) {
        t.target = t.hoverOn ? 0.55 : t.selectedOn ? 0.28 : 0;
        if (t.id === 'gate') t.target = Math.max(t.target, state.gate * 0.34);
        t.glow = damp(t.glow, t.target, 14, dt);
        for (const m of t.mats) m.emissiveIntensity = t.glow;
      }
      stepCarriers(time, dt);
    },
  };
}
