// ---------------------------------------------------------------------------------
// The side path off step 10. A row in that step's card opens
// it: the text steps aside, the camera pulls back from the one die the story was
// looking at to the whole wafer, and the path's own card comes in. While it is open
// the main story is held still and the 3D stage shows the side path's scene
// (three/detour.js). Closing it hands everything back where it was left.
//
// It moves the way the rest of the page does: scrolling runs through one stop's
// animation and on into the next, in one continuous shot (the scene remakes the same
// wafer from stop to stop). Jumping anywhere else is a cut: the picture dips out and back. The picture can also be turned by dragging it and
// poked (a click flaws a die, flaws the wafer, sends an answer down the chips, or
// asks the fixed chip for another model).
// ---------------------------------------------------------------------------------
import gsap from 'gsap';
import { el, damp, lerp, clamp, prefersReducedMotion } from '../lib/util.js';
import { lerpRig } from '../three/objstage.js';
import { chip } from './popover.js';
import { peek, phrase, bars, cap } from './peek.js';
import { STOPS, RACE, SOURCES } from '../data/detour.js';

const RGB = { day: [238, 241, 240], yellow: [242, 199, 58], dark: [14, 17, 20] };
const RIG = ['tx', 'ty', 'tz', 'yaw', 'pitch', 'dist', 'fov'];
const SCROLL = 4200; // how far the wheel turns to cross one stop: about the pace of a long step on the page
const OVER = 0.3; // and how much further, past the last stop, takes you back to the main path
const spell = (s) => (s >= 1 ? `${s.toFixed(1)} seconds` : `${s.toFixed(2)} of a second`);

// What each design is, at the size of a button: the chip in ink, its memory in yellow.
const Y = 'fill="#f5c518"';
const PICS = [
  `<rect x="14" y="4" width="12" height="16"/><rect ${Y} x="6" y="5" width="6" height="6"/><rect ${Y} x="6" y="13" width="6" height="6"/><rect ${Y} x="28" y="5" width="6" height="6"/><rect ${Y} x="28" y="13" width="6" height="6"/>`,
  `<rect x="9" y="1" width="22" height="22"/>${[6, 12, 18].map((y) => [14, 20, 26].map((x) => `<rect ${Y} x="${x - 1.5}" y="${y - 1.5}" width="3" height="3"/>`).join('')).join('')}`,
  [3, 15, 27].map((x) => `<rect x="${x}" y="7" width="10" height="10"/><rect ${Y} x="${x + 3.5}" y="10.5" width="3" height="3"/>`).join(''),
  `<rect x="10" y="2" width="20" height="20"/>${[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => ((r + c) % 2 ? '' : `<rect ${Y} x="${12.5 + c * 4}" y="${4.5 + r * 4}" width="3" height="3"/>`)).join('')).join('')}`,
];

export function initDetour({ stage, journey, actor }) {
  const step = document.getElementById('step-pattern');
  const rest = step?.querySelector('.rest');
  if (!rest) return null;
  const reduced = prefersReducedMotion();
  // on: we hold the stage. swapped: our scene is on it. k: the camera's way out from the one die.
  // scroll: the wheel is driving. pos: where it has asked to be, in stops. at: where we have got to.
  const S = { on: false, busy: false, swapped: false, stop: 0, u: 0, k: 1, snap: true, tween: null, drag: false, denied: false, scroll: false, pos: 0, at: 0, out: 0, quiet: 0, from: { rgb: RGB.day, amb: 'day' } };
  const F = { obj: 1, bg: 1 }; // how much of the picture, and of our own daylight, is showing
  const O = { yaw: 0, pitch: 0, zoom: 1 }; // the reader's own turn of the picture
  const dom = {
    obj: document.getElementById('obj-layer'),
    globe: document.getElementById('globe-layer'),
    backdrop: document.getElementById('backdrop'),
    callouts: document.getElementById('callouts'),
    main: document.querySelector('main'),
    rail: document.getElementById('rail'),
  };

  // ---------- the card ----------
  const tabs = STOPS.map((s, i) =>
    el('button', { type: 'button', role: 'tab', onclick: () => go(i) }, [el('span', { class: 'dt-pic', 'aria-hidden': 'true', html: `<svg viewBox="0 0 40 24" fill="currentColor">${PICS[i]}</svg>` }), s.tab])
  );
  const who = el('span');
  const title = el('h2', { id: 'detour-title' });
  const body = el('div', { class: 'dt-body' });
  const live = el('p', { class: 'dt-live', 'aria-live': 'polite' });
  // what is happening right now, and what it means: changes as the stop is scrolled through
  const nowHead = el('h3');
  const nowText = el('p');
  const now = el('div', { class: 'dt-now', 'aria-live': 'polite' }, [nowHead, nowText]);
  let phase = -1;
  // the way out, always in the same place: the top corner of the card
  const close = el('button', { type: 'button', class: 'dt-x', onclick: () => leave(), 'aria-label': 'Close the side path and go back to the main path', text: 'Close' });
  // the way on: one row that names where it leads, with a line that fills as this stop runs
  const onKind = el('span', { class: 'dt-on-k' });
  const onName = el('span', { class: 'dt-on-t' });
  const onPic = el('span', { class: 'dt-pic', 'aria-hidden': 'true' });
  const onward = el('button', { type: 'button', class: 'dt-on', onclick: () => (S.stop === STOPS.length - 1 ? leave() : go(S.stop + 1)) }, [onKind, onName, onPic, el('i', { 'aria-hidden': 'true' })]);
  const parts = [
    el('p', { class: 'num' }, [el('b', { text: '10' }), who, close]),
    title,
    el('div', { class: 'dt-tabs', role: 'tablist', 'aria-label': 'The side path' }, tabs),
    body,
    onward,
  ];
  const card = el('div', { class: 'dt-card' }, parts);
  const root = el('section', { id: 'detour', 'aria-labelledby': 'detour-title', hidden: true }, card);
  document.body.append(root);

  /** A company's chip, with the name of its product beside the company's. */
  const named = (button, product) => {
    if (button && product) button.append(el('i', { text: product }));
    return button;
  };

  /** The four designs answering the same question, with this stop's own picked out. */
  const raceNote = (mine) => () => ({
    title: 'The same question, four ways',
    body: [bars(RACE.map(([name, what, tps], k) => [name, 1000 / tps, what, spell(1000 / tps), false, k === mine])), cap('Time to write 1,000 tokens, about 750 words, for one user of the same small model. A GPU serves many people at once and runs any model, which this does not show.')],
    src: SOURCES.filter(([n]) => n === 'heise'),
  });

  /** The line under the text: what a click does here, then what your clicks have done. */
  function say() {
    const n = actor.stats();
    const made = n.flaws - 3;
    live.textContent =
      S.stop === 0 && n.good < n.total
        ? `${n.good} of ${n.total} dies still good. A bad flaw costs a whole die.`
        : S.stop === 1 && made > 0
          ? `${made} new ${made === 1 ? 'flaw' : 'flaws'}, and still one working chip. The wiring goes around.`
          : S.stop === 2 && n.sent
            ? `${n.sent} sent down the line, chip to chip.`
            : S.stop === 3 && S.denied
              ? 'It cannot. The numbers are part of the chip.'
              : STOPS[S.stop].hint;
    live.classList.toggle('is-hint', live.textContent === STOPS[S.stop].hint);
  }

  function show(i, arrive = true) {
    const s = STOPS[i];
    who.textContent = `A side path: ${s.who}`;
    title.textContent = s.title;
    tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
    phase = -1;
    body.replaceChildren(
      now,
      live,
      el('dl', { class: 'dt-specs' }, s.specs.map(([k, v]) => el('div', {}, [el('dt', { text: k }), el('dd', { text: v })]))),
      // the companies, as everywhere else on the page: click one for who it is and what it is worth
      el('p', { class: 'who-label', text: s.makersLabel }),
      el('ul', { class: 'who' }, [...(s.makersPlain || []).map(([name, product]) => el('li', {}, el('span', { class: 'chip is-plain' }, [name, product ? el('i', { text: product }) : null]))), ...s.makers.map(([id, product]) => el('li', {}, named(chip(id), product)))])
    );
    // its speed carries a note: all four, side by side
    peek(phrase(body, s.speed), raceNote(s.race));
    const last = i === STOPS.length - 1;
    onKind.replaceChildren(...(last ? ['The end of the side path', el('span', { class: 'for-mouse', text: '. Keep scrolling, or click' })] : ['Next']));
    onName.textContent = last ? 'Back to the main path' : STOPS[i + 1].tab;
    onPic.innerHTML = last ? '' : `<svg viewBox="0 0 40 24" fill="currentColor">${PICS[i + 1]}</svg>`;
    S.denied = false;
    say();
    card.scrollTop = 0;
    // the new words come in a line at a time
    if (arrive && !reduced) gsap.fromTo([title, ...body.children], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.42, stagger: 0.045, ease: 'power2.out', overwrite: true, clearProps: 'opacity,transform' });
  }

  // ---------- moving through a stop ----------
  function pause() {
    S.tween?.kill();
    S.tween = null;
  }
  /** Run this stop's animation once from the start: what a tab or Next does. Scrolling takes over from it. */
  function play() {
    pause();
    S.scroll = false;
    // Always from the start. With "reduce motion" set it waits there, and scrolling runs
    // it (the reader's own hand moving it is not the motion that setting is about).
    S.u = 0;
    S.quiet = performance.now() + 500;
    if (!reduced) S.tween = gsap.to(S, { u: 1, duration: STOPS[S.stop].secs, ease: 'sine.inOut', onComplete: pause });
  }
  const level = () => gsap.to(O, { yaw: 0, pitch: 0, zoom: 1, duration: 0.6, ease: 'power2.out' });
  function go(i) {
    if (i < 0 || i >= STOPS.length || S.busy) return;
    const start = () => {
      S.stop = i;
      level();
      show(i);
      play();
    };
    // the next stop picks up exactly where a finished one ended: no cut is needed
    if (reduced || (i === S.stop + 1 && S.u > 0.97)) return start();
    // anything else is a cut: the picture dips out, changes, and comes back
    S.busy = true;
    pause();
    gsap
      .timeline()
      .to(F, { obj: 0, duration: 0.18, ease: 'power1.in' })
      .add(() => {
        start();
        S.snap = true;
      })
      .to(F, { obj: 1, duration: 0.32, ease: 'power1.out' })
      .add(() => (S.busy = false));
  }

  // ---------- labels on the picture ----------
  const tagEls = [];
  function tags(list) {
    list.forEach((t, i) => {
      const node = (tagEls[i] ||= dom.callouts.appendChild(el('div', { class: 'tag dt-tag' })));
      const at = stage.project(t.at);
      if (node._t !== t.text) node.textContent = node._t = t.text;
      node.dataset.dir = t.dir;
      node.style.setProperty('--x', `${at.x.toFixed(1)}px`);
      node.style.setProperty('--y', `${at.y.toFixed(1)}px`);
      node.classList.toggle('is-on', !at.behind && S.on && F.obj > 0.9 && S.k > 0.9);
    });
    for (let i = list.length; i < tagEls.length; i++) tagEls[i].classList.remove('is-on');
  }

  // ---------- the reader's hands on the picture ----------
  const cv = stage.canvas;
  let P = null;
  cv.addEventListener('pointerdown', (e) => {
    if (!S.on || S.busy) return;
    P = { x: e.clientX, y: e.clientY, moved: 0 };
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {
      // no such pointer to hold on to: the drag still works while it stays over the picture
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!P) return;
    const dx = e.clientX - P.x;
    const dy = e.clientY - P.y;
    P.x = e.clientX;
    P.y = e.clientY;
    P.moved += Math.abs(dx) + Math.abs(dy);
    if (P.moved <= 6) return;
    S.drag = true;
    O.yaw -= dx * 0.006;
    O.pitch = clamp(O.pitch + dy * 0.004, -0.75, 0.75);
  });
  const release = (e) => {
    if (!P) return;
    const still = P.moved <= 6;
    P = null;
    S.drag = false;
    if (still && e.type === 'pointerup') poke(e.clientX, e.clientY);
  };
  cv.addEventListener('pointerup', release);
  cv.addEventListener('pointercancel', release);
  function poke(x, y) {
    if (!S.swapped || S.busy) return;
    const hit = stage.raycast(x, y, actor.targets(S.stop))[0];
    if (!hit || !actor.click(S.stop, hit)) return;
    if (S.stop === 3) S.denied = true;
    say();
  }
  // Scrolling moves through the path, as it does on the rest of the page: through one
  // stop's animation, then on to the next. (A pinch, or the wheel with Ctrl, zooms.)
  addEventListener(
    'wheel',
    (e) => {
      if (!S.on || S.busy || !S.swapped) return;
      // the tail of the scroll that brought you here is not a request to move on
      if (performance.now() < S.quiet) return e.preventDefault();
      const over = e.target instanceof Node ? e.target : document.body;
      if (over.closest?.('#popover, #peek') || (over.parentElement && over.parentElement.closest('#popover, #peek'))) return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        O.zoom = clamp(O.zoom * Math.exp(e.deltaY * 0.004), 0.55, 1.6);
        return;
      }
      // where the card has more text than fits, it scrolls that first
      if (card.contains(over) && card.scrollHeight > card.clientHeight + 1) {
        const end = e.deltaY > 0 ? card.scrollTop + card.clientHeight >= card.scrollHeight - 1 : card.scrollTop <= 0;
        if (!end) return;
      }
      e.preventDefault();
      pause();
      if (!S.scroll) {
        S.scroll = true;
        S.pos = S.at = S.stop + S.u;
      }
      // (a little past the last stop there is the way back: see OVER)
      S.pos = clamp(S.pos + e.deltaY / SCROLL, 0, STOPS.length + OVER);
    },
    { passive: false }
  );

  // ---------- in and out ----------
  const opener = el('button', { class: 'detour-open', type: 'button', text: 'A side path: other ways to use a wafer' });
  (rest.querySelector('.live') || rest.lastElementChild).after(opener);
  opener.addEventListener('click', enter);
  addEventListener('keydown', (e) => {
    if (!S.on || S.busy) return;
    // a company's card or a note, if one was open, has taken this Escape for itself
    if (e.defaultPrevented) return;
    if (e.key === 'Escape') leave();
    else if (e.key === 'ArrowRight') go(S.stop + 1);
    else if (e.key === 'ArrowLeft') go(S.stop - 1);
  });

  /** The story stops driving the stage. Its picture stays up until we have faded it out. */
  function hold() {
    const amb = document.body.dataset.ambient || 'day';
    S.from = { rgb: RGB[amb] || RGB.day, amb };
    journey.hold(true);
    Object.assign(S, { on: true, swapped: false, stop: 0, u: 0, k: 0, scroll: false, out: 0 });
    Object.assign(O, { yaw: 0, pitch: 0, zoom: 1 });
    F.obj = 1;
    F.bg = 0;
    bgWas = '';
    document.documentElement.classList.add('in-detour');
    root.hidden = false;
    dom.obj.style.transform = 'none';
    dom.obj.style.pointerEvents = 'auto';
    dom.globe.style.opacity = '0';
    show(0, false);
  }
  /** Our scene takes its place, the camera close over the one die the story was looking at. */
  function swap() {
    stage.show('detour');
    S.swapped = true;
    S.snap = true;
    document.body.dataset.ambient = 'day';
  }

  function enter() {
    if (S.on || S.busy) return;
    S.busy = true;
    const done = () => {
      S.busy = false;
      play();
      close.focus({ preventScroll: true });
    };
    if (reduced) {
      hold();
      swap();
      S.k = 1;
      F.bg = 1;
      return done();
    }
    const stepCard = step.querySelector('.card');
    gsap.set(parts, { opacity: 0 });
    gsap
      .timeline()
      // the step's own words step aside
      .to(stepCard, { x: -26, duration: 0.34, ease: 'power2.in' })
      .to([dom.main, dom.rail], { opacity: 0, duration: 0.34, ease: 'power2.in' }, '<')
      .add(hold)
      // its picture dips out, ours comes up in its place, already pulling back
      .to(F, { obj: 0, duration: 0.24, ease: 'power1.in' })
      .add(swap)
      .to(F, { obj: 1, duration: 0.4, ease: 'power1.out' })
      .to(F, { bg: 1, duration: 0.9, ease: 'power1.inOut' }, '<')
      .to(S, { k: 1, duration: 1.9, ease: 'power3.inOut' }, '<')
      // and the path's card arrives, a line at a time
      .fromTo(parts, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out' }, '-=1.15')
      .add(() => gsap.set(stepCard, { clearProps: 'transform' }))
      .add(done);
  }

  function leave() {
    if (!S.on || S.busy) return;
    S.busy = true;
    pause();
    const back = () => {
      S.on = false;
      S.swapped = false;
      tags([]);
      root.hidden = true;
      document.documentElement.classList.remove('in-detour');
      dom.obj.style.pointerEvents = '';
      journey.hold(false);
    };
    const done = () => {
      S.busy = false;
      opener.focus({ preventScroll: true });
    };
    if (reduced) {
      back();
      gsap.set([dom.main, dom.rail], { clearProps: 'opacity' });
      return done();
    }
    gsap
      .timeline()
      .to(parts, { opacity: 0, y: -8, duration: 0.22, ease: 'power1.in' })
      .to(F, { obj: 0, duration: 0.26, ease: 'power1.in' }, '<')
      .add(back)
      .set(parts, { clearProps: 'opacity,transform' })
      .to([dom.main, dom.rail], { opacity: 1, duration: 0.45, ease: 'power2.out', clearProps: 'opacity' })
      .add(done);
  }

  let bgWas = '';
  return {
    update(time, dt) {
      if (!S.on) return;
      // the room: from the light of the step we left to plain daylight
      const from = S.from;
      const rgb = from.rgb.map((c, i) => Math.round(lerp(c, RGB.day[i], F.bg))).join(',');
      if (rgb !== bgWas) {
        bgWas = rgb;
        dom.backdrop.style.background = `rgb(${rgb})`;
        document.documentElement.style.setProperty('--bg', `rgb(${rgb})`);
      }
      stage.setAmbient({ day: lerp(+(from.amb === 'day'), 1, F.bg), yellow: lerp(+(from.amb === 'yellow'), 0, F.bg), dark: lerp(+(from.amb === 'dark'), 0, F.bg) });
      dom.obj.style.opacity = F.obj.toFixed(3);
      stage.opacity = 1;
      if (!S.swapped) return;

      if (S.scroll) {
        S.at = damp(S.at, S.pos, 9, dt);
        if (Math.abs(S.at - S.pos) < 0.0004) S.at = S.pos;
        const k = Math.min(STOPS.length - 1, Math.floor(S.at));
        if (k !== S.stop) {
          S.stop = k;
          level();
          show(k);
        }
        S.u = Math.min(1, S.at - k);
        // scrolled on past the end: the last row fills, and then the side path rejoins the main one
        S.out = clamp((S.at - STOPS.length) / OVER);
        if (S.out > 0.999) leave();
      } else S.out = 0;
      onward.style.setProperty('--p', (S.stop === STOPS.length - 1 ? S.out : S.u).toFixed(3));
      const list = STOPS[S.stop].phases;
      let at = 0;
      while (at + 1 < list.length && S.u >= list[at + 1][0]) at++;
      if (at !== phase) {
        phase = at;
        nowHead.textContent = list[at][1];
        nowText.textContent = list[at][2];
        if (!reduced) gsap.fromTo(now, { opacity: 0.25 }, { opacity: 1, duration: 0.35, ease: 'power1.out', overwrite: true });
      }
      const base = actor.pose(S.stop, S.u);
      // left alone, the picture turns a little, slowly, so that it never sits dead still
      const drift = S.drag ? 0 : Math.sin(time * 0.24) * 0.035;
      const want = { ...base, yaw: base.yaw + O.yaw + drift, pitch: clamp(base.pitch + O.pitch, 0.12, 1.42), dist: base.dist * O.zoom };
      // on the way in, the camera starts over one die and backs away to the whole wafer
      const goal = S.k < 1 ? lerpRig({}, actor.start(), want, S.k) : want;
      const direct = S.snap || reduced || S.k < 1;
      for (const key of RIG) stage.rig[key] = direct ? goal[key] : damp(stage.rig[key], goal[key], S.drag ? 14 : 3.4, dt);
      S.snap = false;
      actor.set(S.stop, S.u);
      tags(actor.tags());
    },
  };
}
