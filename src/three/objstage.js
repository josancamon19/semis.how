import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { lerp } from '../lib/util.js';

// Lighting for the three kinds of light the story passes through.
const AMBIENT = {
  day: { sky: 0xffffff, ground: 0xcfd6d8, hemi: 1.75, key: 0xffffff, keyI: 2.3, fill: 0.55, env: 0.6, shadow: 0.1 },
  yellow: { sky: 0xffe98a, ground: 0xdba800, hemi: 1.9, key: 0xfff0a6, keyI: 2.0, fill: 0.4, env: 0.3, shadow: 0.2 },
  dark: { sky: 0x73838f, ground: 0x0b0e11, hemi: 0.5, key: 0xc2d4e2, keyI: 0.95, fill: 0.2, env: 0.16, shadow: 0.4 },
};

const _c1 = new THREE.Color();
const _c2 = new THREE.Color();
const _v = new THREE.Vector3();

function blendColor(target, w, key) {
  target.setRGB(0, 0, 0);
  for (const name of Object.keys(AMBIENT)) {
    if (!w[name]) continue;
    _c1.setHex(AMBIENT[name][key]);
    target.r += _c1.r * w[name];
    target.g += _c1.g * w[name];
    target.b += _c1.b * w[name];
  }
  return target;
}
const blendNum = (w, key) =>
  Object.keys(AMBIENT).reduce((sum, name) => sum + (w[name] || 0) * AMBIENT[name][key], 0);

/**
 * The canvas that shows objects: the GPU, the wafer, the scanner, the rack.
 * One actor is visible at a time. The camera is a simple orbit rig around a target.
 */
export class ObjStage {
  constructor(canvas) {
    this.canvas = canvas;
    const r = (this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.localClippingEnabled = true;
    r.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(r);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.6;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(20, 1, 0.1, 400);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0xcfd6d8, 1.75);
    this.scene.add(this.hemi);

    this.key = new THREE.DirectionalLight(0xffffff, 2.3);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.03;
    this.key.shadow.radius = 5;
    const sc = this.key.shadow.camera;
    sc.near = 1;
    sc.far = 60;
    sc.left = sc.bottom = -10;
    sc.right = sc.top = 10;
    this.keyOffset = new THREE.Vector3(-7, 16, 9);
    this.scene.add(this.key, this.key.target);

    this.fill = new THREE.DirectionalLight(0xffffff, 0.55);
    this.fill.position.set(9, 4, -6);
    this.scene.add(this.fill);

    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 120),
      new THREE.ShadowMaterial({ opacity: 0.17, transparent: true })
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.ground.raycast = () => {};
    this.scene.add(this.ground);

    this.rig = { tx: 0, ty: 0, tz: 0, yaw: 0.6, pitch: 0.4, dist: 20, fov: 20 };
    this.shift = { x: 0, y: 0 }; // fraction of the viewport the picture is pushed right / down
    this.actors = {};
    this.active = null;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.opacity = 1;
    this.groundMul = 1;
    this.fit = 1;
    this.w = 1;
    this.h = 1;
    this.resize();
  }

  add(name, actor) {
    this.actors[name] = actor;
    actor.group.visible = false;
    this.scene.add(actor.group);
    return actor;
  }

  show(name) {
    if (this.active === name) return;
    this.active = name;
    for (const [n, a] of Object.entries(this.actors)) a.group.visible = n === name;
    const a = this.actors[name];
    this.ground.position.y = a && a.groundY != null ? a.groundY : 0;
    this.ground.visible = !(a && a.noGround);
  }

  setAmbient(w) {
    blendColor(this.hemi.color, w, 'sky');
    blendColor(this.hemi.groundColor, w, 'ground');
    blendColor(this.key.color, w, 'key');
    this.hemi.intensity = blendNum(w, 'hemi');
    this.key.intensity = blendNum(w, 'keyI');
    this.fill.intensity = blendNum(w, 'fill');
    this.scene.environmentIntensity = blendNum(w, 'env');
    this.ground.material.opacity = blendNum(w, 'shadow') * this.groundMul;
  }

  setShift(x, y) {
    if (x === this.shift.x && y === this.shift.y) return;
    this.shift.x = x;
    this.shift.y = y;
    this.applyViewOffset();
  }

  applyViewOffset() {
    const { w, h } = this;
    if (this.shift.x || this.shift.y) {
      this.camera.setViewOffset(w, h, -this.shift.x * w, -this.shift.y * h, w, h);
    } else {
      this.camera.clearViewOffset();
    }
  }

  resize() {
    // The canvas is the whole window on a wide screen, and a band across the top of a
    // narrow one (see #stage in the stylesheet): its own size is the size to draw at.
    const w = (this.w = this.canvas.clientWidth || window.innerWidth);
    const h = (this.h = this.canvas.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // The picture gets the right-hand 58% of a wide window, or all of the band.
    // Pull the camera back when that space is narrower than the layout was drawn for.
    this.fit = Math.max(1, 0.928 / (((window.innerWidth > 860 ? 0.58 : 1) * w) / h));
    this.applyViewOffset();
    this.camera.updateProjectionMatrix();
  }

  applyRig() {
    const { tx, ty, tz, yaw, pitch, fov } = this.rig;
    const dist = this.rig.dist * this.fit;
    const cp = Math.cos(pitch);
    this.camera.position.set(tx + dist * cp * Math.sin(yaw), ty + dist * Math.sin(pitch), tz + dist * cp * Math.cos(yaw));
    this.camera.lookAt(tx, ty, tz);
    if (Math.abs(this.camera.fov - fov) > 1e-3) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    this.key.target.position.set(tx, 0, tz);
    this.key.position.set(tx, 0, tz).add(this.keyOffset);
  }

  /** World point -> CSS pixel position in the viewport. */
  project(v, out = {}) {
    _v.copy(v).project(this.camera);
    out.x = (_v.x * 0.5 + 0.5) * this.w;
    out.y = (-_v.y * 0.5 + 0.5) * this.h;
    out.behind = _v.z > 1;
    return out;
  }

  raycast(clientX, clientY, objects) {
    this.pointer.set((clientX / this.w) * 2 - 1, -(clientY / this.h) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.raycaster.intersectObjects(objects, false);
  }

  render(time, dt) {
    if (this.opacity < 0.01) return;
    const a = this.actors[this.active];
    if (a && a.update) a.update(time, dt);
    this.applyRig();
    this.renderer.render(this.scene, this.camera);
  }
}

export function lerpRig(out, a, b, t) {
  for (const k of ['tx', 'ty', 'tz', 'yaw', 'pitch', 'dist', 'fov']) out[k] = lerp(a[k], b[k], t);
  return out;
}

export const rig = (tx, ty, tz, yaw, pitch, dist, fov = 20) => ({ tx, ty, tz, yaw, pitch, dist, fov });
