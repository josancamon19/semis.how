import * as THREE from 'three';

// One palette for the page and the 3D scenes. Named for where each colour comes from in a fab.
export const C = {
  room: 0xeef1f0, // cleanroom wall panels
  ink: 0x14171a, // graphite
  ink2: 0x5a6168,
  yellow: 0xf5c518, // lithography-bay safelight
  yellowDeep: 0xe0a800,
  euv: 0x5b3df5, // how tin plasma is always drawn
  hall: 0x0e1114, // data hall with the lights off
  good: 0x1f9d6b,
  bad: 0xd8452e,

  // materials
  silicon: 0x8a949c,
  siliconDark: 0x2a2c38,
  nickel: 0xd5d9da,
  brass: 0xc7a24c,
  solder: 0x9ea6ab,
  interposer: 0x7b8898,
  mask: 0x1f6a54, // substrate solder mask
  copper: 0xc47a3c,
  tungsten: 0x59636c,
  tin: 0xb89b2a, // titanium nitride really is gold-coloured
  hafnium: 0x6d55e0,
  epi: 0x3f8f86,
  oxide: 0xdde6ea,
  cap: 0xc9b08a,
  hbm: 0x30353d,
  sand: 0xa67a3a,
};

export const col = (hex) => new THREE.Color(hex);

/** Solid, matte, slightly pushed back so ink edge lines always win the depth test. */
export function solid(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.72,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    emissive: C.yellow,
    emissiveIntensity: 0,
    ...opts,
  });
}

export function inkLine(opacity = 0.5, color = C.ink) {
  return new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
}

/** Ink outline along the hard edges of a mesh. Never raycast. */
export function addEdges(mesh, material, angle = 28) {
  const lines = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), material);
  lines.raycast = () => {};
  lines.userData.isEdge = true;
  mesh.add(lines);
  return lines;
}

export function canvasTexture(canvas, { repeat = false } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export const FONT_DISPLAY = '"Sofia Sans Extra Condensed Variable", "Arial Narrow", sans-serif';
export const FONT_LABEL = '"Sofia Sans Semi Condensed Variable", "Arial Narrow", sans-serif';
