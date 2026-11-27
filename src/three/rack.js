import * as THREE from 'three';
import { C, solid, inkLine, addEdges, canvasTexture, makeCanvas } from './palette.js';
import { span, easeInOutCubic, easeOutCubic, lerp, rng } from '../lib/util.js';

const V3 = THREE.Vector3;
const RACK = { w: 1.5, h: 5.0, d: 2.0 };
const TRAY = { w: 1.34, h: 0.15, d: 1.8 };
const SLOTS = 24;
const PITCH = 0.192;
const SLOT_Y0 = 0.3;
const HERO_SLOT = 14;

function bezelTextures(kind) {
  const W = 512;
  const H = 64;
  const [cv, ctx] = makeCanvas(W, H);
  const [ev, etx] = makeCanvas(W, H);
  ctx.fillStyle = kind === 'switch' ? '#3a4651' : kind === 'power' ? '#4a4034' : '#23282e';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (let x = 70; x < W - 70; x += 9) {
    for (let y = 12; y < H - 10; y += 9) ctx.fillRect(x + ((y / 9) % 2 ? 4 : 0), y, 5, 5);
  }
  ctx.fillStyle = '#8b959d';
  ctx.fillRect(14, 18, 34, 28);
  ctx.fillRect(W - 48, 18, 34, 28);
  etx.fillStyle = '#000';
  etx.fillRect(0, 0, W, H);
  const rand = rng(kind.length * 13);
  const leds = kind === 'switch' ? 16 : 4;
  for (let i = 0; i < leds; i++) {
    const x = kind === 'switch' ? 80 + i * 22 : 58 + i * 9;
    const y = kind === 'switch' ? 32 : 14;
    const color = rand() > 0.25 ? '#7dffb5' : '#ffd24a';
    for (const c of [ctx, etx]) {
      c.fillStyle = color;
      c.fillRect(x, y - 3, 5, 5);
    }
  }
  return [canvasTexture(cv), canvasTexture(ev)];
}

/**
 * Boards, servers, racks: the packaged GPU goes onto a board in a tray,
 * and trays fill a rack.
 */
export function createRack() {
  const group = new THREE.Group();
  const edge = inkLine(0.45);
  const lightEdge = inkLine(0.5, 0x9aa5ad);

  // ----- the cabinet -----
  const frameMat = solid(0x2b3036, { roughness: 0.7, metalness: 0.2 });
  const frame = new THREE.Group();
  const fbox = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    addEdges(m, lightEdge);
    frame.add(m);
    return m;
  };
  const hw = RACK.w / 2;
  const hd = RACK.d / 2;
  fbox(RACK.w, 0.16, RACK.d, 0, 0.08, 0);
  fbox(RACK.w, 0.12, RACK.d, 0, RACK.h - 0.06, 0);
  fbox(0.04, RACK.h - 0.28, RACK.d, -hw + 0.02, RACK.h / 2, 0);
  fbox(0.04, RACK.h - 0.28, RACK.d, hw - 0.02, RACK.h / 2, 0);
  fbox(RACK.w - 0.08, RACK.h - 0.28, 0.04, 0, RACK.h / 2, -hd + 0.02);
  group.add(frame);

  // ----- trays -----
  const trayBody = solid(0x353b42, { roughness: 0.6, metalness: 0.3 });
  const bezelMats = {};
  for (const kind of ['compute', 'switch', 'power']) {
    const [map, emissiveMap] = bezelTextures(kind);
    bezelMats[kind] = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.6, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  }
  const kindOf = (k) => (k < 2 || k > 21 ? 'power' : k >= 9 && k <= 12 ? 'switch' : 'compute');
  const trays = [];
  for (let k = 0; k < SLOTS; k++) {
    if (k === HERO_SLOT) continue;
    const kind = kindOf(k);
    const m = new THREE.Mesh(new THREE.BoxGeometry(TRAY.w, TRAY.h, TRAY.d), [trayBody, trayBody, trayBody, trayBody, bezelMats[kind], trayBody]);
    m.position.set(0, SLOT_Y0 + k * PITCH, 0);
    m.castShadow = true;
    addEdges(m, lightEdge);
    group.add(m);
    trays.push({ mesh: m, k });
  }

  // ----- the tray we follow: open, so the board can be seen -----
  const hero = new THREE.Group();
  const heroParts = new THREE.Group();
  hero.add(heroParts);
  const hbox = (w, h, d, x, y, z, mat, parent = heroParts, e = edge) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    if (e) addEdges(m, e);
    parent.add(m);
    return m;
  };
  const wall = solid(0x4a525a, { roughness: 0.6, metalness: 0.3 });
  const floorY = -TRAY.h / 2;
  hbox(TRAY.w, 0.012, TRAY.d, 0, floorY + 0.006, 0, wall);
  hbox(0.012, TRAY.h, TRAY.d, -TRAY.w / 2 + 0.006, 0, 0, wall);
  hbox(0.012, TRAY.h, TRAY.d, TRAY.w / 2 - 0.006, 0, 0, wall);
  hbox(TRAY.w, TRAY.h, 0.012, 0, 0, -TRAY.d / 2 + 0.006, wall);
  const heroBezel = hbox(TRAY.w, TRAY.h, 0.02, 0, 0, TRAY.d / 2 - 0.01, [wall, wall, wall, wall, bezelMats.compute, wall], heroParts, lightEdge);
  const boardY = floorY + 0.03;
  hbox(1.2, 0.014, 1.36, 0, boardY, -0.14, solid(0x1d3f35, { roughness: 0.7 }));
  // manifold for liquid cooling, and a row of connectors at the back
  hbox(1.16, 0.05, 0.1, 0, boardY + 0.03, 0.66, solid(C.copper, { metalness: 0.6, roughness: 0.4 }));
  hbox(1.1, 0.04, 0.07, 0, boardY + 0.03, -0.76, solid(0x16191c, { roughness: 0.5 }));
  // CPU and two network cards
  hbox(0.32, 0.026, 0.32, 0, boardY + 0.02, 0.18, solid(C.nickel, { metalness: 0.6, roughness: 0.4 }));
  hbox(0.19, 0.022, 0.19, -0.3, boardY + 0.018, 0.42, solid(0x2a2e33, { roughness: 0.4 }));
  hbox(0.19, 0.022, 0.19, 0.3, boardY + 0.018, 0.42, solid(0x2a2e33, { roughness: 0.4 }));
  // power stages
  {
    const spots = [];
    for (let i = 0; i < 9; i++) spots.push([-0.52 + i * 0.13, -0.66], [-0.52 + i * 0.13, -0.04]);
    const vr = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.035, 0.05), solid(0x3b4046, { roughness: 0.5 }), spots.length);
    const m4 = new THREE.Matrix4();
    spots.forEach(([x, z], i) => vr.setMatrixAt(i, m4.makeTranslation(x, boardY + 0.024, z)));
    vr.castShadow = true;
    heroParts.add(vr);
  }
  // the two GPU packages, arriving from the packaging line
  const gpus = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(sx * 0.3, boardY + 0.007, -0.35);
    hbox(0.44, 0.012, 0.44, 0, 0.006, 0, solid(C.mask, { roughness: 0.6 }), g);
    hbox(0.44, 0.03, 0.44, 0, 0.027, 0, solid(C.brass, { metalness: 0.7, roughness: 0.4 }), g);
    hbox(0.36, 0.032, 0.36, 0, 0.029, 0, solid(C.nickel, { metalness: 0.55, roughness: 0.42 }), g);
    heroParts.add(g);
    gpus.push({ g, y: g.position.y });
  }
  const cover = hbox(TRAY.w, 0.012, TRAY.d, 0, TRAY.h / 2 - 0.006, 0, wall);
  group.add(hero);

  const heroHome = new V3(0, SLOT_Y0 + HERO_SLOT * PITCH, 0);
  const heroBench = new V3(0, 2.3, 4.4);

  function set(t) {
    // 1. GPUs land on the board
    gpus.forEach((u, i) => {
      const e = easeOutCubic(span(t, 0.05 + i * 0.05, 0.2 + i * 0.05));
      u.g.position.y = u.y + (1 - e) * 0.9;
      u.g.visible = t > 0.04 + i * 0.05;
    });
    // 2. the cover closes
    const close = easeInOutCubic(span(t, 0.24, 0.34));
    cover.position.z = -(1 - close) * (TRAY.d + 0.1);
    cover.visible = close > 0.001;
    // 3. the tray slides into its slot
    const home = easeInOutCubic(span(t, 0.33, 0.5));
    hero.position.lerpVectors(heroBench, heroHome, home);
    hero.rotation.x = lerp(0.5, 0, easeInOutCubic(span(t, 0.2, 0.4)));
    // the cabinet rises once the tray is ready for it
    const built = easeOutCubic(span(t, 0.2, 0.34));
    frame.visible = built > 0.001;
    frame.scale.y = Math.max(0.001, built);
    // 4. the rest follow
    trays.forEach(({ mesh, k }, i) => {
      const t0 = 0.46 + (i / trays.length) * 0.3;
      const e = easeOutCubic(span(t, t0, t0 + 0.1));
      mesh.position.z = (1 - e) * 3.4;
      mesh.visible = t > t0;
      mesh.userData.k = k;
    });
    // 5. power on
    const power = span(t, 0.84, 0.97);
    for (const m of Object.values(bezelMats)) m.emissiveIntensity = power * 2.6;
    heroBezel.visible = true;
  }

  function pose(t, out) {
    const wide = easeInOutCubic(span(t, 0.28, 0.52));
    out.tx = 0;
    out.ty = lerp(2.25, 2.5, wide);
    out.tz = lerp(4.4, 0, wide);
    out.yaw = lerp(0.42, 0.56, wide) + (t - 0.5) * 0.12;
    out.pitch = lerp(0.62, 0.1, wide);
    out.dist = lerp(9.5, 27, wide);
    out.fov = 20;
    return out;
  }

  const TAGS = [
    { id: 'gpus', text: 'Two GPUs', at: new V3(0.7, 0, -0.35), dir: 'e', parent: hero, until: 0.24 },
    { id: 'cpu', text: 'One CPU', at: new V3(0.7, 0, 0.14), dir: 'e', parent: hero, until: 0.24 },
    { id: 'nic', text: 'Two network cards', at: new V3(0.7, 0, 0.5), dir: 'e', parent: hero, until: 0.24 },
  ];

  set(0);
  return { group, groundY: 0, set, pose, tags: TAGS, update() {} };
}
