import * as THREE from 'three';
import { geoEquirectangular, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import world from 'world-atlas/countries-50m.json';
import { C } from './palette.js';
import { clamp, lerp, el } from '../lib/util.js';

const V3 = THREE.Vector3;
const RAD = Math.PI / 180;

// Countries the story names. Index 0 is "everywhere else".
export const COUNTRY = { CN: 1, DE: 2, JP: 3, TW: 4, KR: 5, NL: 6, US: 7, NO: 8 };
const ISO_NUM = { 156: 1, 276: 2, 392: 3, 158: 4, 410: 5, 528: 6, 840: 7, 578: 8 };
const SLOTS = 9; // those, and "everywhere else"

export const ll = (lat, lon, r = 1, out = new V3()) => {
  const p = lat * RAD;
  const l = lon * RAD;
  return out.set(Math.cos(p) * Math.sin(l) * r, Math.sin(p) * r, Math.cos(p) * Math.cos(l) * r);
};

const COUNTRIES = feature(world, world.objects.countries);
// Small enough to fill with flat triangles without them cutting through the sphere.
const FILLED = new Set([COUNTRY.DE, COUNTRY.JP, COUNTRY.TW, COUNTRY.KR, COUNTRY.NL]);
const IDENTITY = new THREE.Quaternion();
const AXIS_X = new V3(1, 0, 0);
const AXIS_Y = new V3(0, 1, 0);
const AXIS_Z = new V3(0, 0, 1);

/** Outline (and, for small countries, a fill) of one country, laid on the sphere. */
function countryShape(f, withFill) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const line = [];
  const pos = [];
  const idx = [];
  for (const rings of polys) {
    for (const ring of rings) {
      for (let i = 0; i < ring.length - 1; i++) {
        const a = ring[i];
        const b = ring[i + 1];
        if (Math.abs(a[0] - b[0]) > 180) continue; // crosses the date line
        line.push(ll(a[1], a[0], 1.0018), ll(b[1], b[0], 1.0018));
      }
    }
    if (!withFill) continue;
    const contour = rings[0].slice(0, -1).map(([x, y]) => new THREE.Vector2(x, y));
    const holes = rings.slice(1).map((r) => r.slice(0, -1).map(([x, y]) => new THREE.Vector2(x, y)));
    const tris = THREE.ShapeUtils.triangulateShape(contour, holes);
    const base = pos.length / 3;
    for (const p of contour.concat(...holes)) {
      const v = ll(p.y, p.x, 1.001);
      pos.push(v.x, v.y, v.z);
    }
    for (const t of tris) idx.push(base + t[0], base + t[1], base + t[2]);
  }
  const lineGeo = new THREE.BufferGeometry().setFromPoints(line);
  let fillGeo = null;
  if (withFill && idx.length) {
    fillGeo = new THREE.BufferGeometry();
    fillGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    fillGeo.setIndex(idx);
  }
  return { lineGeo, fillGeo };
}

const THEME = {
  day: { dot: 0x14171a, hot: 0x14171a, alpha: 0.3, base: 0xf9fafa, rim: 0xc4ccd0, arc: 0x14171a, data: C.euv, pulse: C.euv, marker: C.yellow, ring: 0x14171a, grid: 0.09 },
  night: { dot: 0x8f9ba3, hot: 0xffffff, alpha: 0.45, base: 0x12171b, rim: 0x33404a, arc: C.yellow, data: 0xa694ff, pulse: 0xffffff, marker: C.yellow, ring: 0xffffff, grid: 0.12 },
};

/** Rasterise the land once, then keep the points of an even sphere lattice that fall on it. */
function landDots(count) {
  const W = 4096;
  const H = 2048;
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return [c, c.getContext('2d', { willReadFrequently: true })];
  };
  const [, lctx] = mk();
  const [, ictx] = mk();
  const proj = geoEquirectangular()
    .scale(W / (2 * Math.PI))
    .translate([W / 2, H / 2]);
  const countries = COUNTRIES;
  const lp = geoPath(proj, lctx);
  lctx.fillStyle = '#fff';
  lctx.beginPath();
  lp(countries);
  lctx.fill();
  const ip = geoPath(proj, ictx);
  for (const f of countries.features) {
    const idx = ISO_NUM[Number(f.id)];
    if (!idx) continue;
    ictx.fillStyle = `rgb(${idx * 30},${255 - idx * 30},0)`;
    ictx.beginPath();
    ip(f);
    ictx.fill();
  }
  const L = lctx.getImageData(0, 0, W, H).data;
  const I = ictx.getImageData(0, 0, W, H).data;

  const pos = [];
  const rnd = [];
  const cty = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    const th = i * golden;
    const x = Math.cos(th) * r;
    const z = Math.sin(th) * r;
    const lat = Math.asin(y);
    const lon = Math.atan2(x, z);
    const px = Math.min(W - 1, Math.floor(((lon + Math.PI) / (2 * Math.PI)) * W));
    const py = Math.min(H - 1, Math.floor(((Math.PI / 2 - lat) / Math.PI) * H));
    const o = (py * W + px) * 4;
    if (L[o] < 128) continue;
    pos.push(x, y, z);
    rnd.push(rand());
    const red = I[o];
    const green = I[o + 1];
    const idx = Math.round(red / 30);
    cty.push(red > 0 && red === idx * 30 && green === 255 - red ? idx : 0);
  }
  return { pos: new Float32Array(pos), rnd: new Float32Array(rnd), cty: new Float32Array(cty) };
}

const DOT_VERT = /* glsl */ `
  attribute float aRand;
  attribute float aCountry;
  uniform float uMorph;
  uniform float uSize;
  uniform float uMaxSize;
  uniform float uHL[9];
  varying float vHL;
  varying float vLanded;
  void main() {
    // each grain of sand arrives on its own schedule, spiralling in
    float m = clamp(uMorph * 1.7 - aRand * 0.7, 0.0, 1.0);
    float e = 1.0 - pow(1.0 - m, 3.0);
    vec3 dir = normalize(position);
    float ang = (1.0 - e) * (2.0 + aRand * 2.6);
    float c = cos(ang);
    float s = sin(ang);
    vec3 sw = vec3(dir.x * c + dir.z * s, dir.y + (1.0 - e) * (aRand - 0.5) * 1.5, -dir.x * s + dir.z * c);
    vec3 p = normalize(sw) * mix(2.3 + aRand * 2.4, 1.0, e);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vHL = uHL[int(aCountry + 0.5)];
    vLanded = smoothstep(0.8, 1.0, e);
    // close up, dots stop growing: the country outline takes over from the halftone
    gl_PointSize = min(uMaxSize, uSize * (1.0 + vHL * 0.5) * mix(2.1, 1.0, e) / -mv.z);
  }
`;
const DOT_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uHot;
  uniform vec3 uSand;
  uniform float uAlpha;
  uniform float uFade;
  varying float vHL;
  varying float vLanded;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.36, r);
    vec3 col = mix(uSand, mix(uColor, uHot, vHL), vLanded);
    float a = mix(0.9, mix(uAlpha, 1.0, vHL), vLanded) * soft * uFade;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

const SPHERE_VERT = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const SPHERE_FRAG = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uRim;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec3 n = normalize(vN);
    float ndv = clamp(dot(n, normalize(vV)), 0.0, 1.0);
    float rim = pow(1.0 - ndv, 2.4);
    float light = dot(n, normalize(vec3(-0.45, 0.6, 0.66))) * 0.5 + 0.5;
    vec3 col = mix(uBase, uRim, rim) * mix(0.93, 1.02, light);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

const ARC_VERT = /* glsl */ `
  uniform float uGrow;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // thin the line as the camera closes in, so it stays a line
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * uGrow, 1.0);
  }
`;
const ARC_FRAG = /* glsl */ `
  uniform float uProgress;
  uniform float uActive;
  uniform float uTime;
  uniform float uDashed;
  uniform float uDone;
  uniform vec3 uColor;
  uniform vec3 uPulse;
  varying vec2 vUv;
  void main() {
    if (vUv.x > uProgress) discard;
    if (uDashed > 0.5 && fract(vUv.x * 46.0 - uTime * 0.7) > 0.55) discard;
    // a brighter stretch runs down the line while it is the one being told about
    float run = smoothstep(0.86, 1.0, fract(vUv.x * 1.5 - uTime * 0.22)) * uActive;
    vec3 col = mix(uColor, uPulse, run);
    gl_FragColor = vec4(col, mix(0.3 * uDone, 1.0, uActive));
    #include <colorspace_fragment>
  }
`;

export class Globe {
  constructor(canvas, labelsEl, { places, arcs }) {
    this.canvas = canvas;
    this.labelsEl = labelsEl;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
    this.dist = 3.6;
    this.shift = { x: 0, y: 0 };
    this.opacity = 0;
    this.night = 0;
    this.morph = 0;
    this.time = 0;

    this.earth = new THREE.Group();
    this.scene.add(this.earth);

    // body
    this.sphereMat = new THREE.ShaderMaterial({
      vertexShader: SPHERE_VERT,
      fragmentShader: SPHERE_FRAG,
      uniforms: { uBase: { value: new THREE.Color(THEME.day.base) }, uRim: { value: new THREE.Color(THEME.day.rim) } },
    });
    this.sphere = new THREE.Mesh(new THREE.SphereGeometry(0.992, 96, 64), this.sphereMat);
    this.earth.add(this.sphere);

    // graticule
    {
      const pts = [];
      const R = 0.996;
      for (let lon = -180; lon < 180; lon += 30) {
        for (let lat = -90; lat < 90; lat += 3) pts.push(ll(lat, lon, R), ll(lat + 3, lon, R));
      }
      for (let lat = -60; lat <= 60; lat += 30) {
        for (let lon = -180; lon < 180; lon += 3) pts.push(ll(lat, lon, R), ll(lat, lon + 3, R));
      }
      this.gridMat = new THREE.LineBasicMaterial({ color: THEME.day.dot, transparent: true, opacity: 0.09, depthWrite: false });
      this.grid = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), this.gridMat);
      this.earth.add(this.grid);
    }

    // land, as halftone dots
    {
      const d = landDots(120000);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(d.pos, 3));
      geo.setAttribute('aRand', new THREE.BufferAttribute(d.rnd, 1));
      geo.setAttribute('aCountry', new THREE.BufferAttribute(d.cty, 1));
      geo.boundingSphere = new THREE.Sphere(new V3(), 6);
      this.dotMat = new THREE.ShaderMaterial({
        vertexShader: DOT_VERT,
        fragmentShader: DOT_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uMorph: { value: 0 },
          uSize: { value: 10 },
          uMaxSize: { value: 40 },
          uHL: { value: new Float32Array(SLOTS) },
          uColor: { value: new THREE.Color(THEME.day.dot) },
          uHot: { value: new THREE.Color(THEME.day.hot) },
          uSand: { value: new THREE.Color(C.sand) },
          uAlpha: { value: THEME.day.alpha },
          uFade: { value: 1 },
        },
      });
      this.dots = new THREE.Points(geo, this.dotMat);
      this.earth.add(this.dots);
    }
    this.hl = new Float32Array(SLOTS);
    this.hlTarget = new Float32Array(SLOTS);

    // outlines of the countries the story names, for when the camera comes close
    this.shapes = [];
    for (const f of COUNTRIES.features) {
      const idx = ISO_NUM[Number(f.id)];
      if (!idx) continue;
      const { lineGeo, fillGeo } = countryShape(f, FILLED.has(idx));
      const lineMat = new THREE.LineBasicMaterial({ color: THEME.day.dot, transparent: true, opacity: 0, depthWrite: false });
      const line = new THREE.LineSegments(lineGeo, lineMat);
      line.renderOrder = 2;
      this.earth.add(line);
      let fillMat = null;
      if (fillGeo) {
        fillMat = new THREE.MeshBasicMaterial({ color: THEME.day.dot, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
        const fill = new THREE.Mesh(fillGeo, fillMat);
        fill.renderOrder = 1;
        this.earth.add(fill);
      }
      this.shapes.push({ idx, lineMat, fillMat });
    }
    this.dots.renderOrder = 3;

    // what the reader has done to the view: turned it, zoomed it
    this.userQ = new THREE.Quaternion();
    this.userZoom = 1;
    this.returning = false;
    this.onUser = null;

    // places
    this.places = {};
    const disc = new THREE.CircleGeometry(0.013, 24);
    const ringGeo = new THREE.RingGeometry(0.013, 0.0175, 24);
    const pulseGeo = new THREE.RingGeometry(0.02, 0.0225, 32);
    this.markerMat = new THREE.MeshBasicMaterial({ color: THEME.day.marker });
    this.ringMat = new THREE.MeshBasicMaterial({ color: THEME.day.ring });
    for (const [id, p] of Object.entries(places)) {
      const at = ll(p.lat, p.lon, 1);
      const g = new THREE.Group();
      g.position.copy(at).multiplyScalar(1.004);
      g.quaternion.setFromUnitVectors(AXIS_Z, at);
      const pulseMat = new THREE.MeshBasicMaterial({ color: THEME.day.ring, transparent: true, opacity: 0, depthWrite: false });
      const pulse = new THREE.Mesh(pulseGeo, pulseMat);
      g.add(new THREE.Mesh(disc, this.markerMat), new THREE.Mesh(ringGeo, this.ringMat), pulse);
      g.visible = false;
      this.earth.add(g);
      const label = el('div', { class: 'place', dataset: { dir: p.dir || 'e' } }, [el('b', { text: p.name }), el('span', { text: p.note || '' })]);
      labelsEl.append(label);
      this.places[id] = { ...p, id, at, group: g, pulse, pulseMat, label, on: false, active: false, screen: { x: 0, y: 0, facing: false } };
    }

    // a plain dot and a name, for a company the reader points at
    {
      const g = new THREE.Group();
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.014, 28), new THREE.MeshBasicMaterial({ color: THEME.day.marker }));
      const rim = new THREE.Mesh(new THREE.RingGeometry(0.014, 0.019, 28), this.ringMat);
      g.add(dot, rim);
      g.visible = false;
      g.renderOrder = 6;
      this.earth.add(g);
      const label = el('div', { class: 'place ping' }, [el('b'), el('span')]);
      labelsEl.append(label);
      this.ping = { group: g, dot, label, at: new V3(0, 0, 1), on: false, shown: false };
    }

    // turning and zooming by hand
    {
      const cv = canvas;
      let last = null;
      cv.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        last = { x: e.clientX, y: e.clientY };
        this.returning = false;
        try {
          cv.setPointerCapture(e.pointerId);
        } catch {
          // not every pointer can be captured; dragging still works without it
        }
        cv.classList.add('is-dragging');
        this.onUser?.('start');
      });
      cv.addEventListener('pointermove', (e) => {
        if (!last) return;
        this.dragBy(e.clientX - last.x, e.clientY - last.y);
        last.x = e.clientX;
        last.y = e.clientY;
      });
      const end = () => {
        if (!last) return;
        last = null;
        cv.classList.remove('is-dragging');
        this.onUser?.('end');
      };
      cv.addEventListener('pointerup', end);
      cv.addEventListener('pointercancel', end);
      cv.addEventListener(
        'wheel',
        (e) => {
          // plain scrolling still scrolls the page; pinch (or Ctrl + wheel) zooms the globe
          if (!e.ctrlKey && !e.metaKey) return;
          e.preventDefault();
          this.userZoom = clamp(this.userZoom * Math.exp(e.deltaY * 0.012), 0.2, 1.7);
          this.returning = false;
          this.onUser?.('zoom');
        },
        { passive: false }
      );
    }

    // routes
    this.arcs = {};
    for (const a of arcs) {
      const p0 = this.places[a.from].at;
      const p1 = this.places[a.to].at;
      const omega = p0.angleTo(p1);
      const lift = a.lift ?? clamp(0.02 + 0.17 * (omega / (Math.PI / 2)), 0.02, 0.3);
      const pts = [];
      const n = 72;
      const so = Math.sin(omega);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const k0 = Math.sin((1 - t) * omega) / so;
        const k1 = Math.sin(t * omega) / so;
        const p = new V3(p0.x * k0 + p1.x * k1, p0.y * k0 + p1.y * k1, p0.z * k0 + p1.z * k1);
        pts.push(p.multiplyScalar(1.004 + lift * Math.sin(Math.PI * t)));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const mat = new THREE.ShaderMaterial({
        vertexShader: ARC_VERT,
        fragmentShader: ARC_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uProgress: { value: 0 },
          uGrow: { value: 0 },
          uDone: { value: 1 },
          uActive: { value: 0 },
          uTime: { value: 0 },
          uDashed: { value: a.kind === 'data' ? 1 : 0 },
          uColor: { value: new THREE.Color(a.kind === 'data' ? THEME.day.data : THEME.day.arc) },
          uPulse: { value: new THREE.Color(THEME.day.pulse) },
        },
      });
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 110, 0.0042, 6, false), mat);
      mesh.visible = false;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), this.markerMat);
      head.visible = false;
      this.earth.add(mesh, head);
      this.arcs[a.id] = { ...a, curve, mesh, mat, head, progress: 0, active: 0 };
    }

    this.focusQ = new THREE.Quaternion();
    this._qx = new THREE.Quaternion();
    this._qy = new THREE.Quaternion();
    this._v = new V3();
    this._c1 = new THREE.Color();
    this._c2 = new THREE.Color();
    this.fit = 1;
    this.w = 1;
    this.h = 1;
    this.resize();
  }

  /** The rotation that brings a latitude/longitude to face the camera, north up. */
  static quatFor(lat, lon, out = new THREE.Quaternion()) {
    const qx = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), lat * RAD);
    const qy = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), -lon * RAD);
    return out.copy(qx).multiply(qy);
  }

  setShift(x, y) {
    if (x === this.shift.x && y === this.shift.y) return;
    this.shift.x = x;
    this.shift.y = y;
    this.applyViewOffset();
  }
  applyViewOffset() {
    const { w, h } = this;
    if (this.shift.x || this.shift.y) this.camera.setViewOffset(w, h, -this.shift.x * w, -this.shift.y * h, w, h);
    else this.camera.clearViewOffset();
  }
  resize() {
    // the whole window on a wide screen, a band across the top of a narrow one
    const cv = this.renderer.domElement;
    const w = (this.w = cv.clientWidth || window.innerWidth);
    const h = (this.h = cv.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.fit = Math.max(1, 0.928 / (((window.innerWidth > 860 ? 0.58 : 1) * w) / h));
    this.applyViewOffset();
    this.camera.updateProjectionMatrix();
    this.dotMat.uniforms.uSize.value = h * this.renderer.getPixelRatio() * 0.0122;
    this.dotMat.uniforms.uMaxSize.value = 22 * this.renderer.getPixelRatio();
  }

  setMorph(m) {
    this.morph = m;
    this.dotMat.uniforms.uMorph.value = m;
    const s = clamp((m - 0.15) / 0.6);
    const e = 1 - Math.pow(1 - s, 3);
    this.sphere.scale.setScalar(Math.max(0.001, e));
    this.grid.visible = m > 0.9;
  }

  setNight(n) {
    if (Math.abs(n - this.night) < 0.001 && this._themed) return;
    this._themed = true;
    this.night = n;
    const mix = (key, target) => target.copy(this._c1.setHex(THEME.day[key])).lerp(this._c2.setHex(THEME.night[key]), n);
    mix('dot', this.dotMat.uniforms.uColor.value);
    mix('hot', this.dotMat.uniforms.uHot.value);
    this.dotMat.uniforms.uAlpha.value = lerp(THEME.day.alpha, THEME.night.alpha, n);
    mix('base', this.sphereMat.uniforms.uBase.value);
    mix('rim', this.sphereMat.uniforms.uRim.value);
    mix('dot', this.gridMat.color);
    this.gridMat.opacity = lerp(THEME.day.grid, THEME.night.grid, n);
    mix('marker', this.markerMat.color);
    mix('ring', this.ringMat.color);
    for (const p of Object.values(this.places)) mix('ring', p.pulseMat.color);
    for (const s of this.shapes) {
      mix('hot', s.lineMat.color);
      if (s.fillMat) mix('hot', s.fillMat.color);
    }
    mix('marker', this.ping.dot.material.color);
    for (const a of Object.values(this.arcs)) {
      mix(a.kind === 'data' ? 'data' : 'arc', a.mat.uniforms.uColor.value);
      mix('pulse', a.mat.uniforms.uPulse.value);
    }
  }

  setCountries(list) {
    this.hlTarget.fill(0);
    for (const c of list || []) this.hlTarget[COUNTRY[c]] = 1;
  }

  setArc(id, progress, active) {
    const a = this.arcs[id];
    a.progress = progress;
    a.active = active;
  }

  setPlace(id, on, active, text) {
    const p = this.places[id];
    p.on = on;
    p.active = active;
    if (text && p._text !== text) {
      p._text = text;
      p.label.children[0].textContent = text.name ?? p.name;
      p.label.children[1].textContent = text.note ?? p.note ?? '';
      if (text.dir) {
        p.dir = text.dir;
        p.label.dataset.dir = text.dir;
      }
    }
  }

  screenOf(id) {
    return this.places[id].screen;
  }

  /** Distance from the globe's centre to the camera, after fitting and the reader's zoom. */
  get camZ() {
    return Math.max(1.09, 1 + (this.dist - 1) * this.fit * this.userZoom);
  }

  /** Turn the globe by a drag of this many pixels, so the surface follows the pointer. */
  dragBy(dx, dy) {
    const k = (2 * Math.tan((this.camera.fov * RAD) / 2) * (this.camZ - 1)) / this.h;
    const qy = new THREE.Quaternion().setFromAxisAngle(AXIS_Y, dx * k);
    const qx = new THREE.Quaternion().setFromAxisAngle(AXIS_X, dy * k);
    this.userQ.premultiply(qy).premultiply(qx);
  }

  /** Let the view drift back to where the story has it. */
  resetUser() {
    this.returning = true;
  }
  get userMoved() {
    return this.userQ.angleTo(IDENTITY) > 0.002 || Math.abs(this.userZoom - 1) > 0.002;
  }

  /** Show, or hide, a plain dot and name for a place that is not part of the story's route. */
  setPing(place) {
    const p = this.ping;
    if (!place) {
      p.on = false;
      return;
    }
    ll(place.lat, place.lon, 1, p.at);
    p.group.position.copy(p.at).multiplyScalar(1.0045);
    // Lay the dot flat on the surface. This is worked out in the globe's own frame:
    // lookAt() works in world space, which is wrong once the globe has been turned.
    p.group.quaternion.setFromUnitVectors(AXIS_Z, p.at);
    p.label.children[0].textContent = place.title;
    p.label.children[1].textContent = place.sub || '';
    p.on = true;
  }

  render(time, dt) {
    if (this.opacity < 0.01) return;
    this.time = time;
    if (this.returning) {
      const k = 1 - Math.exp(-4.5 * dt);
      this.userQ.slerp(IDENTITY, k);
      this.userZoom = lerp(this.userZoom, 1, k);
      if (!this.userMoved) {
        this.userQ.identity();
        this.userZoom = 1;
        this.returning = false;
      }
    }
    const camZ = this.camZ;
    this.camera.position.set(0, 0, camZ);
    this.camera.lookAt(0, 0, 0);
    this.earth.quaternion.copy(this.userQ).multiply(this.focusQ);
    // how close the camera is, as the story would measure it
    const near = 1 + (camZ - 1) / this.fit;

    let changed = false;
    for (let i = 1; i < SLOTS; i++) {
      const v = lerp(this.hl[i], this.hlTarget[i], 1 - Math.exp(-6 * dt));
      if (Math.abs(v - this.hl[i]) > 1e-4) changed = true;
      this.hl[i] = v;
    }
    if (changed) this.dotMat.uniforms.uHL.value.set(this.hl);

    const thin = clamp((near - 1) / 2.6, 0.03, 1);

    this.dotMat.uniforms.uFade.value = clamp((near - 1.14) / 0.42, 0, 1);

    // country outlines fade in as the camera closes on a highlighted country
    const closeUp = 1 - clamp((near - 2.9) / 1.6);
    for (const s of this.shapes) {
      const o = this.hl[s.idx] * closeUp * (this.morph > 0.95 ? 1 : 0);
      s.lineMat.opacity = o * 0.6;
      s.lineMat.visible = o > 0.01;
      if (s.fillMat) {
        s.fillMat.opacity = o * lerp(0.08, 0.14, this.night);
        s.fillMat.visible = o > 0.01;
      }
    }
    for (const a of Object.values(this.arcs)) {
      a.mesh.visible = a.progress > 0.002;
      a.mat.uniforms.uGrow.value = 0.0042 * (thin - 1);
      a.mat.uniforms.uDone.value = clamp((near - 1.1) / 0.9, 0.22, 1);
      a.head.scale.setScalar(thin);
      a.mat.uniforms.uProgress.value = a.progress;
      a.mat.uniforms.uActive.value = a.active;
      a.mat.uniforms.uTime.value = time;
      const flying = a.progress > 0.01 && a.progress < 0.995;
      a.head.visible = flying;
      if (flying) a.curve.getPointAt(a.progress, a.head.position);
    }

    const markerScale = clamp((near - 1) / 2.4, 0.045, 1.25);
    this.earth.updateMatrixWorld(true);
    for (const p of Object.values(this.places)) {
      p.group.visible = p.on;
      p.group.scale.setScalar(markerScale * (p.active ? 1.25 : 0.9));
      if (p.active) {
        const f = (time * 0.7 + p.lat * 0.013) % 1;
        p.pulse.scale.setScalar(1 + f * 2.4);
        p.pulseMat.opacity = (1 - f) * 0.7;
      } else p.pulseMat.opacity = 0;

      const wpos = this._v.copy(p.at).applyQuaternion(this.earth.quaternion);
      const facing = wpos.clone().normalize().dot(this.camera.position.clone().sub(wpos).normalize()) > 0.12;
      wpos.project(this.camera);
      p.screen.x = (wpos.x * 0.5 + 0.5) * this.w;
      p.screen.y = (-wpos.y * 0.5 + 0.5) * this.h;
      p.screen.facing = facing;
      const clear = this.w <= 860 || p.screen.x > this.w * 0.42;
      const show = p.on && p.active && facing && clear && this.morph > 0.9 && !this.quiet;
      if (show) {
        p.label.style.setProperty('--x', `${p.screen.x.toFixed(1)}px`);
        p.label.style.setProperty('--y', `${p.screen.y.toFixed(1)}px`);
        // in the narrow band a label sits on whichever side of its dot has room for it
        const dir = this.w <= 860 ? (p.screen.x > this.w * 0.5 ? 'w' : 'e') : p.dir;
        if (dir && p.label.dataset.dir !== dir) p.label.dataset.dir = dir;
      }
      if (p._shown !== show) {
        p._shown = show;
        p.label.classList.toggle('is-on', show);
      }
    }
    // the dot for a company the reader pointed at
    {
      const p = this.ping;
      p.group.visible = p.on;
      const wpos = this._v.copy(p.at).applyQuaternion(this.earth.quaternion);
      const facing = wpos.clone().normalize().dot(this.camera.position.clone().sub(wpos).normalize()) > 0.1;
      const show = p.on && facing;
      if (p.on) {
        p.group.scale.setScalar(markerScale * 1.4);
        wpos.project(this.camera);
        const x = (wpos.x * 0.5 + 0.5) * this.w;
        const y = (-wpos.y * 0.5 + 0.5) * this.h;
        p.label.style.setProperty('--x', `${x.toFixed(1)}px`);
        p.label.style.setProperty('--y', `${y.toFixed(1)}px`);
        p.label.dataset.dir = x > this.w * (this.w <= 860 ? 0.5 : 0.78) ? 'w' : 'e';
      }
      if (p.shown !== show) {
        p.shown = show;
        p.label.classList.toggle('is-on', show);
      }
    }
    this.renderer.render(this.scene, this.camera);
  }
}
