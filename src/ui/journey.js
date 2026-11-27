import * as THREE from 'three';
import { STEPS } from '../data/story.js';
import { COMPANIES } from '../data/companies.js';
import { placeFor } from '../data/market.js';
import { Globe } from '../three/globe.js';
import { el, clamp, lerp, smoothstep, span, damp, easeInOutCubic, prefersReducedMotion } from '../lib/util.js';
import { whoList } from './popover.js';

const AMB_RGB = { day: [238, 241, 240], yellow: [242, 199, 58], dark: [14, 17, 20] };
const COWOS_TAGS = [
  ['W', 'interposer', 'Wafer: the silicon base', 0],
  ['C', 'dies', 'Chips: dies and memory', 0.12],
  ['S', 'substrate', 'Substrate: the board', 0.66],
];

// What the wafer step says at each stage of making one.
const WAFER_TEXT = {
  load: ['Load the pot', 'Chunks of ultra-pure silicon go into a quartz pot. It arrives as a solid, not a liquid.'],
  melt: [null, 'Heaters around the pot take it to about 1,420 °C, just past the point where silicon melts. Argon gas keeps the melt clean.'],
  seed: ['Touch it with a seed', 'A small crystal of silicon is lowered until it just touches the surface.'],
  pull: ['Pull, slowly', 'The seed is drawn up, turning, at less than a millimetre a minute. Silicon freezes onto it in the seed’s own pattern, so the whole thing is one crystal.'],
  lay: ['One crystal', 'The finished crystal is ground to an even 300 mm across.'],
  slice: ['Slice it', 'It is sawn into discs less than a millimetre thick.'],
  polish: ['Polish to a mirror', 'Each disc is ground, etched and polished. This is what the fab buys.'],
};

// What the lithography step says as you go round the machine and then into it.
const SCANNER_TEXT = {
  size: ['The size of a bus', 'About 100,000 parts and two kilometres of cable. It reaches the fab in some 40 freight containers and is put together on site.'],
  laser: ['The laser is downstairs', 'The laser that powers it comes from Trumpf. It sits on the floor below the cleanroom, and its beam is carried up to the machine in a sealed tube.'],
  open: ['Take the covers off', 'Air absorbs this light, so its whole path runs in a vacuum: the source at one end, the wafer at the other.'],
  light: ['Make the light', 'About 50,000 droplets of molten tin cross the chamber every second. The laser hits each one twice, and it flashes into a plasma that gives off EUV light: 13.5 nanometres, far shorter than any light used before it.'],
  mirrors: ['No glass, only mirrors', 'Nothing transparent can focus this light, so there is not one lens. Mirrors from Zeiss steer it, each coated in over 100 layers. Scaled up to the size of Germany, their tallest bump would be about a tenth of a millimetre.'],
  print: ['Print', 'The light bounces off the mask, picks up the pattern, and lands on the wafer four times smaller. Mask and wafer slide past each other in step while it prints.'],
  end: ['About 70 a year', 'That is all of them, for every chip factory in the world. ASML expects to build just over 100 a year by 2030.'],
};

// What the pattern step says: at the die, through the zoom, and as the layers go on.
const PATTERN_TEXT = {
  die: ['One die', 'One copy of the pattern, about as large as the machine can print in one exposure: 26 by 33 millimetres. It holds about 100 billion transistors.'],
  flat: ['The pattern is flat', 'Seen from above, this is all of it: strips and squares, the same few shapes over and over. Twenty transistors are in view.'],
  stack: ['One drawing per layer', 'Lift them apart and the pattern is a short stack of flat drawings, each printed from its own mask. A real chip has dozens.'],
  build: [null, 'Light only marks where. After each exposure the fab etches material away, or lays it down, wherever the drawing says. Then the next drawing goes on top.'],
  built: ['Flat drawings, stacked into 3D', 'Transistors at the bottom, copper wiring above. A real chip carries on up through ten or more layers of wiring.'],
};
// What it says on the way in, by how wide the view still is (in nanometres).
const ZOOM_TEXT = [
  [2.6e6, 'The die is blocks. Inside each purple one is a tile, repeated twenty times.'],
  [3.5e5, 'One tile: math units, a small fast scratchpad memory and a scheduler.'],
  [1.0e4, 'Blocks inside blocks. A human hair is about 70 micrometres thick.'],
  [600, 'Rows of cells, each a handful of transistors. A red blood cell is about 8 micrometres across.'],
  [0, 'Narrower than one wave of visible light, which is why printing it takes a far shorter wavelength.'],
];
const SWITCH_TEXT = {
  arrive: ['A gate crossing a fin', 'Each crossing is one transistor. The fin stands up so the gate can wrap it on three sides. That grip is what lets a switch this small turn fully off.'],
  on: ['Voltage on: current flows', 'Charge is pulled into the fin under the gate and crosses from source to drain.'],
  off: ['Voltage off: blocked', 'The channel closes. Charge piles up at the gate and waits.'],
};
// What the data center step says, from the air down into one aisle.
const SITE_TEXT = {
  site: ['Mostly not computers', 'The racks are in the eight buildings. Nearly everything else on the site is there to bring power in or take heat out.'],
  hall: ['One building', 'Four data halls round a utility block. Each hall holds about 500 racks and draws up to 25 megawatts.'],
  rows: ['Take a roof off', 'Row after row of racks. Water runs to every chip in a closed loop, and the chillers outside cool it again.'],
  aisle: ['One aisle', 'The lights stay off unless someone comes in to work. Each cabinet is a rack like the one you just built: about a ton and a half, drawing up to 142 kilowatts.'],
};
/** "1.8 mm across", "70 micrometres across", "290 nanometres across": two figures, no more. */
function across(nm) {
  const two = (x) => (x >= 100 ? Math.round(x / 10) * 10 : x >= 10 ? Math.round(x) : Math.round(x * 10) / 10);
  if (nm >= 1e6) return `${two(nm / 1e6)} mm across`;
  if (nm >= 1e3) return `${two(nm / 1e3)} micrometres across`;
  return `${two(nm)} nanometres across`;
}

const _v = new THREE.Vector3();
const _p = {};

/** How pure silicon has to be, drawn as a count of nines. */
function purityLadder(rows, note) {
  return [
    el(
      'div',
      { class: 'purity' },
      rows.map(([name, pct, words, nines]) =>
        el('div', { class: 'p-row' }, [
          el('span', { class: 'p-name', text: name }),
          el('span', { class: 'p-pct', text: pct }),
          el('span', { class: 'p-nines' }, [
            ...Array.from({ length: nines }, () => el('i')),
            el('span', { text: words }),
          ]),
        ])
      )
    ),
    note ? el('p', { class: 'src', text: note }) : null,
  ];
}

function buildStep(s, i) {
  const no = String(i + 1).padStart(2, '0');
  const card = el('div', { class: 'card' }, [
    el('p', { class: 'num' }, [el('b', { text: no }), el('span', { text: s.place })]),
    s.cowos
      ? el('p', {
          class: 'cowos',
          'aria-hidden': 'true',
          html: '<span data-k="C">C</span><i>o</i><span data-k="W">W</span><i>o</i><span data-k="S">S</span>',
        })
      : null,
    el('h2', { text: s.title }),
    ...s.body.map((t) => el('p', { text: t })),
    s.toggle ? el('label', { class: 'switch' }, [el('input', { type: 'checkbox', checked: true, dataset: { gate: '1' } }), 'Voltage on the gate']) : null,
    s.readout ? el('p', { class: 'readout', dataset: { readout: s.readout }, 'aria-live': 'off' }) : null,
    s.talk
      ? el('div', { class: 'talk' }, [
          el('p', { class: 'ask' }, [el('span', { text: s.talk.askLabel }), s.talk.ask]),
          el('p', { class: 'say', 'aria-label': s.talk.tokens.join('') }, [
            el('span', { text: s.talk.sayLabel }),
            ...s.talk.tokens.map((t) => el('b', { class: 'tok', 'aria-hidden': 'true', text: t })),
          ]),
          el('p', { class: 'count' }),
        ])
      : null,
    ...(s.purity ? purityLadder(s.purity, s.purityNote) : []),
    s.compare
      ? el('table', { class: 'compare' }, [
          el('thead', {}, el('tr', {}, [el('td'), ...s.compare.cols.map((c) => el('th', { scope: 'col', text: c }))])),
          el(
            'tbody',
            {},
            s.compare.rows.map(([label, ...cells]) => el('tr', {}, [el('th', { scope: 'row', text: label }), ...cells.map((c) => el('td', { text: c }))]))
          ),
        ])
      : null,
    s.facts
      ? el(
          'dl',
          { class: 'facts' },
          s.facts.map(([k, v]) => el('div', {}, [el('dt', { text: k }), el('dd', { text: v })]))
        )
      : null,
    s.analogy ? el('p', { class: 'analogy', text: s.analogy }) : null,
    s.note ? el('p', { class: 'src', text: s.note }) : null,
    s.more
      ? el('details', {}, [
          el('summary', { text: s.more.label }),
          el(
            'div',
            {},
            s.more.body.map((t) => el('p', { text: t }))
          ),
        ])
      : null,
    ...whoList(s.who, s.whoLabel),
    ...whoList(s.who2, s.who2Label),
  ]);
  return el('article', { class: 'step', id: `step-${s.id}`, style: `--len:${s.len}` }, el('div', { class: 'col' }, card));
}

/**
 * Reads the scroll position and decides everything the fixed stage shows:
 * which canvas, which light, where the globe looks, how far each animation has run.
 */
export function createJourney({ stage, actors, explorer, places, arcs }) {
  const { gpu, ingot, fab, scanner, rack, pattern, datacenter } = actors;
  // the transistor the journey switches: the one inside the pattern, not the hero's
  const transistor = pattern.toi;
  const reduced = prefersReducedMotion();
  const dom = {
    journey: document.getElementById('journey'),
    rail: document.getElementById('rail'),
    parties: document.getElementById('parties'),
    backdrop: document.getElementById('backdrop'),
    objLayer: document.getElementById('obj-layer'),
    globeLayer: document.getElementById('globe-layer'),
    callouts: document.getElementById('callouts'),
  };

  const globe = new Globe(document.getElementById('globe-canvas'), document.getElementById('globe-labels'), { places, arcs });

  // ---------- build the text column and the chapter rail ----------
  const stepEls = STEPS.map((s, i) => {
    const node = buildStep(s, i);
    dom.journey.append(node);
    return node;
  });
  const railLinks = STEPS.map((s, i) => {
    const no = String(i + 1).padStart(2, '0');
    const a = el('a', { href: `#step-${s.id}`, 'aria-label': `Step ${no}: ${s.title}` }, el('span', {}, [no, el('i', { text: ` ${s.title}` })]));
    dom.rail.append(a);
    return a;
  });

  // ---------- what the globe needs to know about each step ----------
  const arcStep = {};
  const placeFirst = {};
  const perStep = STEPS.map((s, si) => {
    if (!s.globe) return null;
    for (const [id, t0, t1] of s.globe.routes) arcStep[id] = { step: si, t0, t1 };
    const map = {};
    for (const [id, at, text] of s.globe.places) {
      map[id] = { at, text };
      if (!placeFirst[id]) placeFirst[id] = { step: si, at };
    }
    const keys = s.globe.focus.map(([t, lat, lon, dist]) => ({ t, q: Globe.quatFor(lat, lon), dist }));
    return { map, keys };
  });
  const defaultText = Object.fromEntries(Object.entries(places).map(([id, p]) => [id, { name: p.name, note: p.note, dir: p.dir }]));

  function focusAt(keys, t) {
    let j = 0;
    while (j < keys.length - 2 && t > keys[j + 1].t) j++;
    const a = keys[j];
    const b = keys[Math.min(j + 1, keys.length - 1)];
    const u = b.t > a.t ? easeInOutCubic(span(t, a.t, b.t)) : 1;
    globe.focusQ.slerpQuaternions(a.q, b.q, u);
    globe.dist = lerp(a.dist, b.dist, u);
  }

  // ---------- segments of the page ----------
  const segs = [
    { key: 'o:hero', view: 'object', actor: 'gpu', ambient: 'day', hero: true },
    ...STEPS.map((s, si) => ({
      key: s.view === 'globe' ? 'g' : `o:${s.actor}`,
      view: s.view,
      actor: s.actor,
      ambient: s.ambient,
      portal: s.portal,
      step: s,
      si,
      el: stepEls[si],
    })),
    { key: 'x', view: 'none', ambient: STEPS[STEPS.length - 1].ambient, after: true },
  ];

  function measure() {
    const sy = window.scrollY;
    const jt = dom.journey.getBoundingClientRect().top + sy;
    segs[0].top = 0;
    segs[0].bottom = jt;
    STEPS.forEach((s, si) => {
      const r = stepEls[si].getBoundingClientRect();
      segs[si + 1].top = r.top + sy;
      segs[si + 1].bottom = r.bottom + sy;
    });
    const last = segs[segs.length - 2];
    segs[segs.length - 1].top = last.bottom;
    segs[segs.length - 1].bottom = last.bottom + window.innerHeight;
    const wide = window.innerWidth > 860;
    stage.setShift(wide ? 0.14 : 0, wide ? 0 : -0.15);
    globe.setShift(wide ? 0.14 : 0, wide ? 0 : -0.15);
  }

  function locate(yc) {
    for (let k = 0; k < segs.length; k++) {
      const s = segs[k];
      if (yc < s.bottom || k === segs.length - 1) return { k, t: clamp((yc - s.top) / (s.bottom - s.top)) };
    }
    return { k: 0, t: 0 };
  }

  const ambOf = (seg, t) => {
    const a = seg.ambient;
    if (a === 'hall') {
      // daylight outside the data center, lights off once you are in the hall
      const k = datacenter.night('site', t);
      return { day: 1 - k, yellow: 0, dark: k };
    }
    return { day: +(a === 'day'), yellow: +(a === 'yellow'), dark: +(a === 'dark') };
  };
  const mixW = (a, b, k) => ({ day: lerp(a.day, b.day, k), yellow: lerp(a.yellow, b.yellow, k), dark: lerp(a.dark, b.dark, k) });

  // ---------- tags on object scenes ----------
  const tagEls = {};
  const liveTags = new Set();
  function tag(id, x, y, dir, big, text) {
    // skip a label that would sit under the masthead, off the page, or in the text column
    if (y < 78 || y > stage.h - 24 || (stage.w > 860 && x < stage.w * 0.41)) return;
    let node = tagEls[id];
    if (!node) {
      node = tagEls[id] = el('div', { class: 'tag' });
      dom.callouts.append(node);
    }
    const key = `${big || ''}|${text}`;
    if (node._key !== key) {
      node._key = key;
      node.replaceChildren(...(big ? [el('b', { text: big })] : []), text);
    }
    node.dataset.dir = dir || 'e';
    node.style.setProperty('--x', `${x.toFixed(1)}px`);
    node.style.setProperty('--y', `${y.toFixed(1)}px`);
    node.classList.add('is-on');
    liveTags.add(id);
  }
  function flushTags() {
    for (const [id, node] of Object.entries(tagEls)) if (!liveTags.has(id)) node.classList.remove('is-on');
    liveTags.clear();
  }

  // ---------- small DOM writers that only touch the page when something changed ----------
  const cache = {};
  const put = (name, value, fn) => {
    if (cache[name] === value) return;
    cache[name] = value;
    fn(value);
  };
  const readouts = {};
  for (const node of dom.journey.querySelectorAll('[data-readout]')) readouts[node.dataset.readout] = node;
  const setReadout = (name, big, small) =>
    put(`r:${name}`, `${big}|${small}`, () => readouts[name].replaceChildren(big, el('small', { text: small })));

  const gateBox = dom.journey.querySelector('[data-gate]');
  let gateManual = false;
  gateBox?.addEventListener('change', () => {
    gateManual = true;
    transistor.setOn(gateBox.checked);
  });
  const cowosEls = [...dom.journey.querySelectorAll('.cowos [data-k]')];
  const talk = [...dom.journey.querySelectorAll('.talk .tok')];
  const talkCount = dom.journey.querySelector('.talk .count');

  const S = { y: window.scrollY, k: 0, t: 0, u: 0, objOp: 1, globeOp: 0, seg: segs[0] };

  // The last globe step at or before each step: what the globe shows if it is called up
  // while an object scene is on.
  const globeBefore = [];
  STEPS.forEach((s, si) => globeBefore.push(s.globe ? si : si ? globeBefore[si - 1] : 0));

  // ---------- finding a company on the globe ----------
  // Point at a company's name on a map step and the globe turns to where it is, with a
  // dot and its name. It goes back to the story when you move away or scroll on.
  const P = { k: 0, target: 0, q: new THREE.Quaternion(), dist: 3.3, id: null, holdUntil: 0, timer: 0, hover: 0, chip: null, y0: 0, k0: 0 };
  function findCompany(id, hold = 0) {
    const seg = S.seg;
    // only where the map is already on show: an object scene is never swapped out for it
    if (!seg.step || seg.view !== 'globe') return;
    const place = placeFor(id, seg.step.id);
    if (!place) return;
    clearTimeout(P.timer);
    P.id = id;
    P.target = 1;
    // where the page was when this started: scrolling on from here ends it
    P.y0 = window.scrollY;
    P.k0 = S.k;
    Globe.quatFor(place.lat, place.lon, P.q);
    // come in closer where the neighbours are close together
    P.dist = { TW: 1.3, NL: 2.0, BE: 2.0, AT: 2.1, DE: 2.2, KR: 2.1, JP: 2.5, GB: 2.6 }[place.cc] || 3.3;
    globe.setPing({ lat: place.lat, lon: place.lon, title: COMPANIES[id].name, sub: [place.city, place.kind].filter(Boolean).join(', ') });
    globe.resetUser();
    if (hold) P.holdUntil = performance.now() + hold;
  }
  function letGo(delay = 280) {
    clearTimeout(P.timer);
    P.timer = setTimeout(() => (P.target = 0), Math.max(delay, P.holdUntil - performance.now()));
  }
  /** Drop it now: the reader has scrolled on, and the story takes the stage back. */
  function dropNow() {
    clearTimeout(P.timer);
    clearTimeout(P.hover);
    P.target = 0;
    P.holdUntil = 0;
    P.chip = null;
    // the dot and name go at once; the globe eases back on its own
    globe.setPing(null);
    P.id = null;
  }
  const journeyChip = (node) => {
    const c = node?.closest?.('.chip');
    return c && dom.journey.contains(c) ? c : null;
  };
  // Only a real movement of the pointer counts. A name that slides under a resting
  // pointer while the page scrolls must not send the globe anywhere.
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const c = journeyChip(e.target);
    if (c === P.chip) return;
    P.chip = c;
    clearTimeout(P.hover);
    if (!c) return letGo();
    const y = window.scrollY;
    P.hover = setTimeout(() => {
      if (P.chip === c && Math.abs(window.scrollY - y) < 4) findCompany(c.dataset.id);
    }, 170);
  });
  dom.journey.addEventListener('focusin', (e) => {
    // keyboard focus only; a mouse click is handled below
    const c = journeyChip(e.target);
    if (c && c.matches(':focus-visible')) findCompany(c.dataset.id);
  });
  dom.journey.addEventListener('focusout', (e) => {
    if (journeyChip(e.target)) letGo();
  });
  dom.journey.addEventListener('click', (e) => {
    const c = journeyChip(e.target);
    if (!c) return;
    findCompany(c.dataset.id, 4500);
    letGo(4500);
  });

  // ---------- turning the globe by hand ----------
  // The reader's view holds until they scroll on; then it eases back to the story's.
  const U = { active: false, y: 0, k: -1 };
  globe.onUser = () => {
    U.active = true;
    U.y = window.scrollY;
    U.k = S.k;
  };

  function update(time, dt) {
    const vh = window.innerHeight;
    const y = window.scrollY;
    S.y = reduced ? y : damp(S.y, y, 11, dt);
    if (Math.abs(S.y - y) < 0.4) S.y = y;
    const { k, t } = locate(S.y + vh / 2);
    const seg = segs[k];
    const prev = segs[k - 1];
    const next = segs[k + 1];
    S.k = k;
    S.t = t;
    S.seg = seg;

    // Scroll distance into this segment and its length, both in percent of the viewport.
    // The text is pinned from 0 to len - 100; `u` runs a little wider than that, so
    // things are already moving as the text arrives and still settling as it leaves.
    const into = ((S.y - seg.top) / vh) * 100;
    const len = ((seg.bottom - seg.top) / vh) * 100;
    const pinned = Math.max(1, len - 100);
    const u = clamp((into + 30) / (pinned + 60));
    S.u = u;

    // ----- which canvas, how visible -----
    const fin = !prev || prev.key === seg.key ? 1 : smoothstep(-47, -31, into);
    const fout = !next || next.key === seg.key ? 1 : 1 - smoothstep(pinned + 31, pinned + 47, into);
    const op = fin * fout;
    let objOp = seg.view === 'object' ? op * explorer.state.fade : 0;
    // the picture dips out for a moment as the camera goes through the data center's roof
    if (seg.actor === 'datacenter') objOp *= datacenter.dip(seg.step.mode, u);
    let globeOp = seg.view === 'globe' ? op : 0;

    // a company being looked for brings the globe forward, whatever was showing;
    // scrolling on, or reaching another step, hands the stage straight back
    if (P.target && (Math.abs(y - P.y0) > 14 || P.k0 !== k)) dropNow();
    P.k = damp(P.k, P.target, P.target ? 5.5 : 9, dt);
    if (!P.target && P.k < 0.004) {
      P.k = 0;
      if (P.id) {
        globe.setPing(null);
        P.id = null;
      }
    }
    if (!seg.step) P.target = 0;
    const peek = seg.step ? easeInOutCubic(P.k) : 0;
    const showGlobe = globeOp > 0.004;
    S.objOp = objOp;
    S.globeOp = globeOp;
    stage.opacity = objOp;
    globe.opacity = globeOp;

    const near = t < 0.5 ? prev : next;
    let origin = '50% 50%';
    let gScale = 1 + 0.16 * (1 - (seg.view === 'globe' ? op : peek));
    if (seg.view === 'globe' && near && near.view === 'object' && near.portal) {
      const sc = globe.screenOf(near.portal);
      origin = `${sc.x.toFixed(0)}px ${sc.y.toFixed(0)}px`;
      gScale = 1 + 1.7 * Math.pow(1 - op, 1.6);
    }
    put('gOp', globeOp.toFixed(3), (v) => (dom.globeLayer.style.opacity = v));
    put('gTf', `${origin}|${gScale.toFixed(3)}`, () => {
      dom.globeLayer.style.transformOrigin = origin;
      dom.globeLayer.style.transform = `scale(${gScale.toFixed(3)})`;
    });
    put('oOp', objOp.toFixed(3), (v) => (dom.objLayer.style.opacity = v));
    put('oTf', (1 - 0.1 * (1 - (seg.view === 'object' ? op : 0))).toFixed(3), (v) => (dom.objLayer.style.transform = `scale(${v})`));
    put('oPe', objOp > 0.5, (v) => (dom.objLayer.style.pointerEvents = v ? 'auto' : 'none'));
    put('gPe', globeOp > 0.5, (v) => (dom.globeLayer.style.pointerEvents = v ? 'auto' : 'none'));

    if (U.active && (Math.abs(y - U.y) > 60 || U.k !== k)) {
      U.active = false;
      globe.resetUser();
    }
    if (!showGlobe && globe.userMoved) {
      globe.userQ.identity();
      globe.userZoom = 1;
    }

    // ----- the light -----
    let W = ambOf(seg, u);
    if (into < -38 && prev) W = mixW(ambOf(prev, 1), W, 0.5 + 0.5 * smoothstep(-50, -38, into));
    else if (into > pinned + 38 && next) W = mixW(W, ambOf(next, 0), 0.5 * smoothstep(pinned + 38, pinned + 50, into));
    const rgb = [0, 1, 2].map((c) => Math.round(AMB_RGB.day[c] * W.day + AMB_RGB.yellow[c] * W.yellow + AMB_RGB.dark[c] * W.dark));
    put('bg', rgb.join(','), (v) => (dom.backdrop.style.background = `rgb(${v})`));
    const overPaper = dom.parties.getBoundingClientRect().top < 56;
    const name = overPaper ? 'day' : W.dark > 0.5 ? 'dark' : W.yellow > 0.5 ? 'yellow' : 'day';
    put('amb', name, (v) => (document.body.dataset.ambient = v));
    put('paper', overPaper, (v) => document.body.classList.toggle('over-paper', v));
    stage.setAmbient(W);
    globe.setNight(W.dark);

    // ----- page state -----
    put('hero', !!seg.hero, (v) => document.body.classList.toggle('in-hero', v));
    put('inj', !!seg.step, (v) => document.body.classList.toggle('in-journey', v));
    put('step', seg.step ? seg.step.id : '', (v) => (document.body.dataset.step = v));
    put('rail', seg.step ? seg.si : -1, (v) => railLinks.forEach((a, i) => (i === v ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'))));
    explorer.setActive(!!seg.hero);

    // ----- the globe -----
    if (showGlobe && seg.step) {
      // on a globe step, that step; otherwise the map as the last globe step left it
      const gi = seg.step.globe ? seg.si : globeBefore[seg.si];
      const gu = seg.step.globe ? u : 1;
      const g = STEPS[gi].globe;
      const info = perStep[gi];
      focusAt(info.keys, gu);
      if (peek > 0) {
        globe.focusQ.slerp(P.q, peek);
        globe.dist = lerp(globe.dist, P.dist, peek);
      }
      globe.quiet = peek > 0.4;
      globe.setMorph(g.sand ? smoothstep(0.0, 0.6, gu) : 1);
      globe.setCountries(g.countries);
      for (const id of Object.keys(globe.arcs)) {
        const a = arcStep[id];
        const p = a.step < gi ? 1 : a.step > gi ? 0 : smoothstep(a.t0, a.t1, gu);
        globe.setArc(id, p, g.finale || a.step === gi ? 1 : 0);
      }
      for (const id of Object.keys(globe.places)) {
        const first = placeFirst[id];
        const here = info.map[id];
        const on = !!first && (first.step < gi || (first.step === gi && gu >= first.at));
        globe.setPlace(id, on, !!here && gu >= here.at && on, here?.text || defaultText[id]);
      }
    }

    // ----- the object scenes -----
    if (seg.view === 'object' && !seg.hero) {
      stage.show(seg.actor);
      if (seg.actor === 'ingot') {
        ingot.set(u);
        ingot.pose(u, stage.rig);
        const r = ingot.readout;
        const [big, small] = WAFER_TEXT[r.stage];
        setReadout('wafer', big || `Melt it: ${r.temp.toLocaleString('en-US')} °C`, small);
      } else if (seg.actor === 'scanner') {
        scanner.set(u);
        scanner.pose(u, stage.rig, stage.w <= 860);
        setReadout('scanner', ...SCANNER_TEXT[scanner.readout.phase]);
      } else if (seg.actor === 'fab') {
        if (seg.step.mode === 'print') {
          fab.setPrint(u);
          fab.pose('print', u, stage.rig, stage.w <= 860);
          const r = fab.readout;
          if (r.done) setReadout('print', 'Three layers down', 'A real chip takes dozens.');
          else setReadout('print', `Layer ${r.layer} of 3`, `Exposure ${r.shot} of ${r.shots}. A real chip takes dozens of layers.`);
        } else {
          fab.setTest(u);
          fab.pose('test', u, stage.rig, stage.w <= 860);
          const r = fab.readout;
          if (r.phase === 0) setReadout('yield', 'A finished wafer', 'Now let a little dust land on it.');
          else if (r.phase === 1) setReadout('yield', `${r.small}% good`, `Cut into phone-size dies: ${r.smallCount} of them, ${r.dust} dust particles.`);
          else setReadout('yield', `${r.big}% good`, `Cut into GPU-size dies: ${r.bigCount} of them, the same ${r.dust} particles. A simulation, not a real yield figure.`);
        }
      } else if (seg.actor === 'pattern') {
        const mode = seg.step.mode;
        pattern.set(mode, u);
        pattern.pose(mode, u, stage.rig, stage.w <= 860);
        const r = pattern.readout;
        if (mode === 'pattern') {
          if (r.phase === 'zoom') setReadout('pattern', across(r.nm), ZOOM_TEXT.find(([min]) => r.nm >= min)[1]);
          else if (r.phase === 'build') setReadout('pattern', `${r.layer} of 5: ${r.name}`, PATTERN_TEXT.build[1]);
          else setReadout('pattern', ...PATTERN_TEXT[r.phase]);
        } else {
          transistor.setHover(null);
          transistor.setSelected(null);
          if (!gateManual) {
            // on as you arrive, off for a stretch, then on again
            const on = u > 0.14 && !(u > 0.52 && u < 0.76);
            transistor.setOn(on);
            if (gateBox && gateBox.checked !== on) gateBox.checked = on;
          }
          setReadout('switch', ...SWITCH_TEXT[r.phase === 'arrive' ? 'arrive' : transistor.state.on ? 'on' : 'off']);
        }
      } else if (seg.actor === 'gpu') {
        const a = span(u, 0.02, 0.95);
        gpu.set({ explode: 0, assembly: a, slide: 0, lift: 0 });
        gpu.setHbmOpen(0);
        stage.ground.position.y = -0.09;
        gpu.setHover(null);
        gpu.setSelected(null);
        Object.assign(stage.rig, { tx: 0, ty: 0.42, tz: 0, yaw: lerp(1.05, 0.6, a), pitch: lerp(0.5, 0.4, a), dist: 25, fov: 20 });
        cowosEls.forEach((node) => {
          const need = COWOS_TAGS.find((c) => c[0] === node.dataset.k)[3];
          put(`cw:${node.dataset.k}`, a > need + 0.02, (v) => node.classList.toggle('is-on', v));
        });
      } else if (seg.actor === 'rack') {
        rack.set(u);
        rack.pose(u, stage.rig);
      } else if (seg.actor === 'datacenter') {
        const mode = seg.step.mode;
        // the reply is written a token at a time as you scroll
        const said = mode === 'tokens' ? Math.round(span(u, 0.14, 0.84) * talk.length) : 0;
        datacenter.set(mode, u, said);
        datacenter.pose(mode, u, stage.rig, stage.w <= 860);
        if (mode === 'site') setReadout('site', ...SITE_TEXT[datacenter.readout.phase]);
        if (mode === 'tokens') {
          put('said', said, (n) => {
            talk.forEach((node, i) => node.classList.toggle('is-on', i < n));
            talkCount.textContent = n === 0 ? 'Scroll, and it answers.' : n < talk.length ? `Token ${n} of ${talk.length}` : `${talk.length} tokens. That is the whole reply.`;
          });
        }
      }
      if (seg.step.id !== 'transistor') gateManual = false;
    }
  }

  /** After the frame is drawn: labels that follow things in the 3D scene. */
  function post() {
    const seg = S.seg;
    // the transistor gets its named parts once the camera has closed in on it
    if (!seg.hero) explorer.post(seg.step?.id === 'transistor' && S.objOp > 0.9 && S.u > 0.2 ? 'transistor' : null, transistor);
    if (seg.view === 'object' && !seg.hero && S.objOp > 0.9 && stage.w > 860) {
      const u = S.u;
      if (seg.actor === 'scanner') {
        for (const g of scanner.tagsAt(u)) {
          stage.project(_v.copy(g.at), _p);
          tag(`scan:${g.id}`, _p.x, _p.y, g.dir, null, g.text);
        }
      } else if (seg.actor === 'pattern') {
        for (const g of pattern.tags()) {
          stage.project(_v.copy(g.at), _p);
          tag(`pat:${g.id}`, _p.x, _p.y, g.dir, null, g.text);
        }
      } else if (seg.actor === 'fab' && seg.step.mode !== 'test' && u > 0.05 && u < 0.95) {
        for (const g of fab.tags) {
          stage.project(_v.copy(g.at), _p);
          tag(`fab:${g.id}`, _p.x, _p.y, g.dir, null, g.text);
        }
      } else if (seg.actor === 'datacenter') {
        for (const g of datacenter.tagsAt(seg.step.mode, u)) {
          stage.project(_v.copy(g.at), _p);
          tag(`dc:${g.id}`, _p.x, _p.y, g.dir, null, g.text);
        }
      } else if (seg.actor === 'rack') {
        for (const g of rack.tags) {
          if (u > g.until || u < 0.03) continue;
          g.parent.localToWorld(_v.copy(g.at));
          stage.project(_v, _p);
          tag(`rack:${g.id}`, _p.x, _p.y, g.dir, null, g.text);
        }
      } else if (seg.actor === 'gpu') {
        const a = span(u, 0.02, 0.95);
        const rows = [];
        for (const [letter, type, text, need] of COWOS_TAGS) {
          if (a < need + 0.05 || a > 0.985) continue;
          const at = gpu.anchorOf(type, stage);
          if (at) rows.push({ letter, text, x: at.x, y: at.y });
        }
        rows.sort((p, q) => p.y - q.y);
        const colX = Math.min(stage.w - 232, Math.max(0, ...rows.map((r) => r.x)) + 14);
        let prevY = -1e9;
        for (const r of rows) {
          const y = Math.max(r.y, prevY + 50);
          prevY = y;
          tag(`cowos:${r.letter}`, colX, y, 'e', r.letter, r.text);
        }
      }
    }
    flushTags();
  }

  function scrollToStep(id) {
    const si = STEPS.findIndex((s) => s.id === id);
    if (si < 0) return;
    const s = segs[si + 1];
    window.scrollTo({ top: s.top - window.innerHeight * 0.04, behavior: reduced ? 'auto' : 'smooth' });
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    if (id.startsWith('step-')) {
      e.preventDefault();
      scrollToStep(id.slice(5));
    } else if (id === 'journey') {
      e.preventDefault();
      scrollToStep(STEPS[0].id);
    } else if (id === 'gpu') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    } else if (id === 'parties') {
      e.preventDefault();
      window.scrollTo({ top: dom.parties.getBoundingClientRect().top + window.scrollY, behavior: reduced ? 'auto' : 'smooth' });
    }
  });

  measure();
  // If the text column changes height after the last resize (a late font, a narrower
  // layout settling), every step below it has moved: measure again.
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => measure()).observe(dom.journey);
  return {
    globe,
    state: S,
    update,
    post,
    measure,
    scrollToStep,
    render(time, dt) {
      globe.render(time, dt);
    },
    resize() {
      globe.resize();
      measure();
    },
  };
}
