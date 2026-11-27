import * as THREE from 'three';
import { addEdges, canvasTexture, makeCanvas } from './palette.js';

// Shared by the two scenes that follow EUV light from mirror to mirror:
// the lithography machine, and the wafer being printed.

const UP = new THREE.Vector3(0, 1, 0);

/**
 * A light path is a list of points. A point with a radius `r` is a mirror: its face is
 * worked out here from where the light comes from and where it goes next, so every
 * bounce is a true reflection. Any point with a face also gets the plane that stops a
 * beam being drawn behind it.
 */
export function tracePath(path, fill = 0.85) {
  path.forEach((p, i) => {
    if (p.r) {
      const a = path[i - 1].at.clone().sub(p.at).normalize();
      const b = path[i + 1].at.clone().sub(p.at).normalize();
      p.face = a.clone().add(b).normalize();
      // as wide as the mirror can take, seen at the angle the light arrives
      p.beam = fill * p.r * p.face.dot(a);
    }
    if (p.face) p.plane = new THREE.Plane(p.face.clone(), -p.face.dot(p.at));
  });
  return path;
}

// A shaft of light that is brightest along its middle and fades at its edges.
const BEAM_VERT = /* glsl */ `
  #include <clipping_planes_pars_vertex>
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalMatrix * normal;
    vView = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }`;
const BEAM_FRAG = /* glsl */ `
  #include <clipping_planes_pars_fragment>
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    #include <clipping_planes_fragment>
    float f = abs(dot(normalize(vNormal), normalize(vView)));
    gl_FragColor = vec4(uColor, uOpacity * (0.2 + 0.8 * f * f));
    #include <colorspace_fragment>
  }`;

export const beamUniforms = (hex = 0x7c5cff) => ({ uColor: { value: new THREE.Color(hex) }, uOpacity: { value: 1 } });

/**
 * The stretch of beam between two points of a path. It starts at `p` and its y scale
 * (0 to 1) grows it toward `q`. It runs on a little past each mirror, and that mirror's
 * plane cuts it off flush with the glass.
 */
export function beamMesh(p, q, uniforms, overrun = 0.4) {
  const dir = q.at.clone().sub(p.at).normalize();
  const len = p.at.distanceTo(q.at);
  const e0 = p.plane ? overrun : 0;
  const e1 = q.plane ? overrun : 0;
  const slope = (q.beam - p.beam) / len;
  const full = len + e0 + e1;
  const geo = new THREE.CylinderGeometry(Math.max(0.004, q.beam + slope * e1), Math.max(0.004, p.beam - slope * e0), full, 40, 1, true);
  geo.translate(0, full / 2, 0);
  const m = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: BEAM_VERT,
      fragmentShader: BEAM_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      clipping: true,
      clippingPlanes: [p.plane, q.plane].filter(Boolean),
    })
  );
  m.position.copy(p.at).addScaledVector(dir, -e0);
  m.quaternion.setFromUnitVectors(UP, dir);
  m.raycast = () => {};
  return m;
}

export function glowTexture() {
  const [cv, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return canvasTexture(cv);
}

/** A soft spot of light that always faces the viewer. */
export function glowSprite(map, hex, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: hex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.setScalar(size);
  s.raycast = () => {};
  return s;
}

/**
 * A round mirror at a traced path point: the glass, the cell behind it, and the arm
 * that holds it off the wall at `wallZ`. `depth` is the thickness of the glass.
 */
export function addMirror(parent, p, { glass, back, edge, depth, wallZ }) {
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, depth, 48), [back, glass, back]);
  disc.quaternion.setFromUnitVectors(UP, p.face);
  disc.position.copy(p.at).addScaledVector(p.face, -depth / 2);
  disc.castShadow = true;
  addEdges(disc, edge, 40);
  const cell = new THREE.Mesh(new THREE.CylinderGeometry(p.r * 0.66, p.r * 0.84, depth * 2, 28), back);
  cell.quaternion.copy(disc.quaternion);
  cell.position.copy(p.at).addScaledVector(p.face, -depth * 2);
  cell.castShadow = true;
  const hub = p.at.clone().addScaledVector(p.face, -depth * 2.86);
  const reach = Math.abs(hub.z - wallZ);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(depth * 0.64, depth * 0.64, reach, 14), back);
  arm.rotation.x = Math.PI / 2;
  arm.position.set(hub.x, hub.y, (hub.z + wallZ) / 2);
  arm.castShadow = true;
  parent.add(disc, cell, arm);
  return disc;
}
