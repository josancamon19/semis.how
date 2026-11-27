import gsap from 'gsap';
import { PARTS, PART_ORDER, LEVELS, BLOCKS, TRANSISTOR, TRANSISTOR_ORDER } from '../data/parts.js';
import { el, damp, clamp, prefersReducedMotion } from '../lib/util.js';
import { whoList } from './popover.js';

// Where the camera sits for each part: yaw, pitch, distance, and the lowest layer
// that should lift clear so the part can be seen.
const VIEW = {
  lid: { yaw: 0.62, pitch: 0.5, dist: 25, clear: 99 },
  dies: { yaw: 0.5, pitch: 0.74, dist: 19, clear: 5 },
  hbm: { yaw: 0.86, pitch: 0.5, dist: 15, clear: 5 },
  joints: { yaw: 0.62, pitch: 0.34, dist: 21, clear: 4 },
  interposer: { yaw: 0.62, pitch: 0.6, dist: 22, clear: 3 },
  substrate: { yaw: 0.62, pitch: 0.5, dist: 26, clear: 1 },
  bga: { yaw: 0.62, pitch: -0.34, dist: 26, clear: 99 },
};
const HOME = { yaw: 0.62, pitch: 0.38, dist: 37 };
const RIG_KEYS = ['tx', 'ty', 'tz', 'yaw', 'pitch', 'dist'];

const shown = (obj) => {
  for (let o = obj; o; o = o.parent) if (!o.visible) return false;
  return true;
};

/**
 * The hero: a GPU you can take apart. Point at a layer, click to open it,
 * and keep going down: package, die, transistor.
 */
export function createExplorer({ stage, gpu, transistor }) {
  const dom = {
    intro: document.getElementById('intro'),
    detail: document.getElementById('detail'),
    callouts: document.getElementById('callouts'),
    leaders: document.getElementById('leaders'),
    slider: document.getElementById('explode'),
    scale: document.getElementById('scale'),
    canvas: stage.canvas,
    tip: el('div', { class: 'tip', role: 'status' }),
  };
  document.body.append(dom.tip);

  const S = {
    active: true,
    level: 'package',
    part: null,
    block: null,
    tpart: null,
    explode: 0,
    explodeTarget: 0,
    slide: 0,
    slideTarget: 0,
    hbm: 0,
    hbmTarget: 0,
    lift: 0,
    liftTarget: 0,
    liftFrom: 99,
    fade: 1,
    orbit: { yaw: 0, pitch: 0 },
    drag: null,
    sliding: false,
    hover: null,
  };
  const cur = { tx: 0, ty: 0, tz: 0, yaw: HOME.yaw, pitch: HOME.pitch, dist: HOME.dist, fov: 20 };
  const tgt = { ...cur };
  const reduced = prefersReducedMotion();

  // ---------- camera ----------
  function aim() {
    const put = (p, yaw, pitch, dist) => Object.assign(tgt, { tx: p.x, ty: p.y, tz: p.z, yaw, pitch, dist });
    if (S.level === 'transistor') return put({ x: 0, y: 2.25, z: 0 }, 0.7, 0.34, 31);
    if (S.level === 'die') {
      const f = gpu.focus('dies');
      if (S.block) {
        const b = gpu.blockCenter(S.block.side, S.block.block);
        f.lerp(b, 0.4);
        return put(f, 0, 1.3, 10.5);
      }
      return put(f, 0, 1.3, 12.2);
    }
    if (S.level === 'hbm') {
      const f = gpu.focus('hbm');
      f.y += 0.45 * S.hbm;
      return put(f, 0.86, 0.34, 7.6);
    }
    if (S.part) {
      const v = VIEW[S.part];
      return put(gpu.focus(S.part), v.yaw, v.pitch, v.dist);
    }
    // closer while the package is whole, pulling back as it comes apart
    return put(gpu.center(), HOME.yaw, HOME.pitch, 20 + (HOME.dist - 20) * S.explode);
  }
  function snapRig() {
    aim();
    Object.assign(cur, tgt);
  }

  // ---------- detail panel ----------
  function block(d, extra = {}) {
    return [
      el('h2', { text: d.title }),
      d.what ? el('p', { class: 'what', text: d.what }) : null,
      ...(d.body || []).map((t) => el('p', { text: t })),
      extra.toggle
        ? el('label', { class: 'switch' }, [
            el('input', {
              type: 'checkbox',
              checked: transistor.state.on,
              onchange: (e) => transistor.setOn(e.currentTarget.checked),
            }),
            'Voltage on the gate',
          ])
        : null,
      d.facts
        ? el(
            'dl',
            { class: 'facts' },
            d.facts.map(([k, v]) => el('div', {}, [el('dt', { text: k }), el('dd', { text: v })]))
          )
        : null,
      ...whoList(d.who, d.whoLabel),
    ];
  }

  function renderDetail() {
    const home = S.level === 'package' && !S.part;
    dom.intro.hidden = !home;
    dom.detail.hidden = home;
    document.body.classList.toggle('is-drilled', S.level !== 'package' || !!S.part);
    dom.scale.textContent = LEVELS[S.level].scale;
    if (home) return;

    const crumbs = [['The package', () => go('package', null)]];
    let d;
    let extra = {};
    let backLabel = 'Back to the whole package';
    let backFn = () => go('package', null);
    if (S.level === 'package') {
      d = PARTS[S.part];
      crumbs.push([d.label, null]);
    } else if (S.level === 'die') {
      if (S.block) {
        d = BLOCKS[S.block.block.type];
        crumbs.push(['The dies', () => selectBlock(null)], [d.title, null]);
        backLabel = 'Back to both dies';
        backFn = () => selectBlock(null);
      } else {
        d = LEVELS.die;
        crumbs.push(['The dies', null]);
      }
    } else if (S.level === 'hbm') {
      d = LEVELS.hbm;
      crumbs.push([LEVELS.hbm.crumb, null]);
    } else {
      crumbs.push(['The dies', () => go('die')]);
      backLabel = 'Back to the dies';
      backFn = () => go('die');
      if (S.tpart) {
        d = TRANSISTOR[S.tpart];
        crumbs.push(['One transistor', () => selectTPart(null)], [d.label, null]);
      } else {
        d = LEVELS.transistor;
        crumbs.push(['One transistor', null]);
      }
      extra = { toggle: true };
    }

    const nav = el(
      'nav',
      { class: 'crumbs', 'aria-label': 'Where you are' },
      crumbs.flatMap(([label, fn], i) => [
        i ? el('span', { 'aria-hidden': 'true', text: '/' }) : null,
        fn ? el('button', { type: 'button', onclick: fn, text: label }) : el('span', { 'aria-current': 'page', text: label }),
      ])
    );
    const actions = el('div', { class: 'actions' }, [
      d.drill ? el('button', { class: 'btn', type: 'button', onclick: () => go(d.drill.level), text: d.drill.label }) : null,
      el('button', { class: 'btn quiet', type: 'button', onclick: backFn, text: backLabel }),
    ]);
    dom.detail.replaceChildren(nav, ...block(d, extra).filter(Boolean), actions);
  }

  // ---------- the staged opening ----------
  // The package is shown whole, then its layers lift apart in one slow move. The reader
  // taking over (the slider, a part, scrolling on) ends it at once.
  let introTween = null;
  function endIntro(finish) {
    if (!introTween) return;
    introTween.kill();
    introTween = null;
    if (finish) S.explodeTarget = 1;
  }

  // ---------- state changes ----------
  function selectPart(id) {
    S.part = id;
    gpu.setSelected(id);
    if (id) {
      endIntro(false);
      S.explodeTarget = 1;
      S.liftFrom = VIEW[id].clear;
      S.liftTarget = VIEW[id].clear < 99 ? 1 : 0;
    } else S.liftTarget = 0;
    gsap.to(S.orbit, { yaw: 0, pitch: 0, duration: 0.5, ease: 'power2.out' });
    renderDetail();
  }
  function selectBlock(hit) {
    S.block = hit;
    gpu.setBlockSelected(hit?.side, hit?.block);
    renderDetail();
  }
  function selectTPart(id) {
    S.tpart = id;
    transistor.setSelected(id);
    renderDetail();
  }

  function applyLevel(level, part) {
    S.level = level;
    setHover(null);
    gpu.setBlockHover(null, null);
    S.orbit.yaw = S.orbit.pitch = 0;
    if (level === 'package') {
      S.slideTarget = 0;
      S.hbmTarget = 0;
      S.block = null;
      gpu.setBlockSelected(null, null);
      stage.show('gpu');
      selectPart(part === undefined ? S.part : part);
    } else if (level === 'die') {
      stage.show('gpu');
      S.part = 'dies';
      gpu.setSelected(null);
      S.explodeTarget = 1;
      S.slideTarget = 1;
      S.hbmTarget = 0;
      S.liftTarget = 0;
      S.block = null;
      gpu.setBlockSelected(null, null);
    } else if (level === 'hbm') {
      S.part = 'hbm';
      gpu.setSelected(null);
      S.explodeTarget = 1;
      S.slideTarget = 1;
      S.hbmTarget = 1;
      S.liftTarget = 0;
    } else if (level === 'transistor') {
      stage.show('transistor');
      S.tpart = null;
      transistor.setSelected(null);
      transistor.setOn(true);
    }
    renderDetail();
  }

  function go(level, part) {
    if (level === S.level && level !== 'package') return;
    const cut = level === 'transistor' || S.level === 'transistor';
    if (!cut) return applyLevel(level, part);
    gsap.killTweensOf(S, 'fade');
    gsap.to(S, {
      fade: 0,
      duration: reduced ? 0 : 0.22,
      ease: 'power1.in',
      onComplete: () => {
        applyLevel(level, part);
        snapRig();
        gsap.to(S, { fade: 1, duration: reduced ? 0 : 0.35, ease: 'power1.out' });
      },
    });
  }

  function back() {
    if (S.level === 'package') {
      if (S.part) selectPart(null);
    } else if (S.level === 'die') {
      if (S.block) selectBlock(null);
      else go('package', null);
    } else if (S.level === 'hbm') go('package', null);
    else if (S.tpart) selectTPart(null);
    else go('die');
  }

  // ---------- pointing ----------
  function setHover(id, tipText, x, y) {
    S.hover = id;
    if (S.level === 'transistor') transistor.setHover(id);
    else gpu.setHover(S.level === 'package' ? id : null);
    dom.canvas.style.cursor = id ? 'pointer' : S.level === 'die' ? 'default' : 'grab';
    if (tipText) {
      dom.tip.textContent = tipText;
      dom.tip.style.setProperty('--x', `${x}px`);
      dom.tip.style.setProperty('--y', `${y}px`);
    }
    dom.tip.classList.toggle('is-on', !!tipText);
    for (const set of Object.values(calloutSets)) for (const c of set) c.button.classList.toggle('is-hot', c.id === id);
  }

  function probe(x, y) {
    if (S.level === 'transistor') {
      const hit = stage.raycast(x, y, transistor.pickables)[0];
      return hit ? { id: hit.object.userData.type, label: TRANSISTOR[hit.object.userData.type].label } : null;
    }
    if (S.level === 'die') {
      const hit = stage.raycast(x, y, gpu.dieMeshes)[0];
      const b = hit && gpu.blockFromHit(hit);
      return b ? { id: b.block.id, block: b, label: BLOCKS[b.block.type].title } : null;
    }
    if (S.level === 'hbm') return null;
    const hit = stage.raycast(x, y, gpu.pickables).find((h) => shown(h.object));
    return hit ? { id: hit.object.userData.type, label: PARTS[hit.object.userData.type].label } : null;
  }

  function hoverAt(x, y) {
    const p = probe(x, y);
    if (S.level === 'die') gpu.setBlockHover(p?.block.side, p?.block.block);
    setHover(p ? p.id : null, p ? p.label : null, x, y);
  }

  function clickAt(x, y) {
    const p = probe(x, y);
    if (S.level === 'package') {
      if (!p) return selectPart(null);
      if (S.part === p.id && PARTS[p.id].drill) return go(PARTS[p.id].drill.level);
      return selectPart(p.id);
    }
    if (S.level === 'die') return selectBlock(p ? p.block : null);
    if (S.level === 'transistor') return selectTPart(p ? p.id : null);
  }

  const cv = dom.canvas;
  cv.addEventListener('pointerdown', (e) => {
    if (!S.active || e.button !== 0) return;
    S.drag = { x: e.clientX, y: e.clientY, yaw: S.orbit.yaw, pitch: S.orbit.pitch, moved: false };
    gsap.killTweensOf(S.orbit);
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {
      // not every pointer can be captured; dragging still works without it
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!S.active) return;
    const d = S.drag;
    if (d) {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) d.moved = true;
      if (d.moved && S.level !== 'die') {
        S.orbit.yaw = d.yaw - dx * 0.006;
        S.orbit.pitch = clamp(d.pitch + dy * 0.005, -0.9, 0.9);
        dom.canvas.style.cursor = 'grabbing';
        dom.tip.classList.remove('is-on');
      }
      return;
    }
    hoverAt(e.clientX, e.clientY);
  });
  const release = (e) => {
    const d = S.drag;
    S.drag = null;
    if (!S.active || !d) return;
    if (!d.moved && e.type === 'pointerup') clickAt(e.clientX, e.clientY);
    else hoverAt(e.clientX, e.clientY);
  };
  cv.addEventListener('pointerup', release);
  cv.addEventListener('pointercancel', release);
  cv.addEventListener('pointerleave', () => {
    if (!S.drag) {
      setHover(null);
      gpu.setBlockHover(null, null);
    }
  });
  cv.addEventListener('dblclick', (e) => {
    if (!S.active || S.level !== 'package') return;
    const p = probe(e.clientX, e.clientY);
    if (p && PARTS[p.id].drill) go(PARTS[p.id].drill.level);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && S.active && !e.defaultPrevented) back();
  });

  dom.slider.addEventListener('input', () => {
    endIntro(false);
    S.explodeTarget = dom.slider.value / 100;
  });
  dom.slider.addEventListener('pointerdown', () => (S.sliding = true));
  window.addEventListener('pointerup', () => (S.sliding = false));

  // ---------- callouts down the right-hand side ----------
  const NS = 'http://www.w3.org/2000/svg';
  function makeSet(order, data, pick) {
    return order.map((id) => {
      const d = data[id];
      const button = el(
        'button',
        {
          class: 'callout',
          type: 'button',
          hidden: true,
          onclick: () => pick(id),
          onmouseenter: () => S.active && setHover(id),
          onmouseleave: () => S.active && setHover(null),
          onfocus: () => S.active && setHover(id),
          onblur: () => S.active && setHover(null),
        },
        [d.label, el('small', { text: d.sub })]
      );
      const path = document.createElementNS(NS, 'path');
      const dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('r', '2.6');
      path.style.display = dot.style.display = 'none';
      dom.callouts.append(button);
      dom.leaders.append(path, dot);
      return { id, button, path, dot, on: false };
    });
  }
  const calloutSets = {
    package: makeSet(PART_ORDER, PARTS, (id) => (S.part === id && PARTS[id].drill ? go(PARTS[id].drill.level) : selectPart(id))),
    transistor: makeSet(TRANSISTOR_ORDER, TRANSISTOR, (id) => selectTPart(id)),
  };

  /** `force` shows one set of labels outside the hero; `src` is the model they point at. */
  function layoutCallouts(force = null, src = null) {
    const wide = stage.w > 860;
    let live = wide ? force : null;
    let alpha = 1;
    dom.callouts.classList.toggle('is-static', !!force);
    if (!force && S.active && wide && S.fade > 0.85) {
      if (S.level === 'package') {
        alpha = clamp((S.explode - 0.5) / 0.3);
        if (alpha > 0) live = 'package';
      } else if (S.level === 'transistor') live = 'transistor';
    }
    for (const [name, set] of Object.entries(calloutSets)) {
      const actor = name === 'package' ? gpu : src || transistor;
      const on = name === live;
      const rows = [];
      if (on) {
        for (const c of set) {
          const a = actor.anchorOf(c.id, stage);
          if (a && a.y > 70 && a.y < stage.h - 30 && a.x > stage.w * 0.36 && a.x < stage.w - 215) rows.push({ c, a });
        }
      }
      const colX = Math.min(stage.w - 206, Math.max(0, ...rows.map((r) => r.a.x)) + 54);
      rows.sort((p, q) => p.a.y - q.a.y);
      let prev = -1e9;
      const live_ids = new Set();
      for (const { c, a } of rows) {
        const y = Math.max(a.y, prev + 48);
        prev = y;
        live_ids.add(c.id);
        c.button.style.setProperty('--x', `${colX.toFixed(1)}px`);
        c.button.style.setProperty('--y', `${y.toFixed(1)}px`);
        c.button.style.opacity = alpha;
        c.path.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${(colX - 5).toFixed(1)} ${y.toFixed(1)}`);
        c.dot.setAttribute('cx', a.x.toFixed(1));
        c.dot.setAttribute('cy', a.y.toFixed(1));
        c.path.style.opacity = c.dot.style.opacity = alpha * (c.id === S.hover ? 1 : 0.55);
      }
      for (const c of set) {
        const show = live_ids.has(c.id);
        if (show !== c.on) {
          c.on = show;
          c.button.hidden = !show;
          c.path.style.display = c.dot.style.display = show ? '' : 'none';
        }
      }
    }
  }

  // ---------- frame ----------
  function update(time, dt) {
    if (!S.active) return;
    S.explode = damp(S.explode, S.explodeTarget, 4.2, dt);
    if (Math.abs(S.explode - S.explodeTarget) < 0.0005) S.explode = S.explodeTarget;
    S.slide = damp(S.slide, S.slideTarget, 4.5, dt);
    S.hbm = damp(S.hbm, S.hbmTarget, 4.5, dt);
    S.lift = damp(S.lift, S.liftTarget, 4.5, dt);
    gpu.set({ explode: S.explode, assembly: 1, slide: S.slide, lift: S.lift, liftFrom: S.liftFrom });
    gpu.setHbmOpen(S.hbm < 0.002 ? 0 : S.hbm);
    if (!S.sliding) dom.slider.value = Math.round(S.explode * 100);
    stage.groundMul = 1 - S.slide;
    stage.ground.position.y = -0.09 - 1.0 * S.explode;

    aim();
    for (const k of RIG_KEYS) cur[k] = damp(cur[k], tgt[k], 4.2, dt);
    const sway = !reduced && !S.drag && S.level !== 'die' ? Math.sin(time * 0.33) * 0.055 : 0;
    Object.assign(stage.rig, cur);
    stage.rig.yaw += S.orbit.yaw + sway;
    stage.rig.pitch = clamp(cur.pitch + S.orbit.pitch, -1.2, 1.45);
  }

  function setActive(on) {
    if (on === S.active) return;
    S.active = on;
    if (!on) {
      setHover(null);
      gpu.setBlockHover(null, null);
      dom.tip.classList.remove('is-on');
      endIntro(true);
      gsap.killTweensOf(S);
      S.fade = 1;
      S.drag = null;
      if (S.level !== 'package' || S.part) {
        S.level = 'package';
        S.part = S.block = S.tpart = null;
        gpu.setSelected(null);
        gpu.setBlockSelected(null, null);
        S.slide = S.slideTarget = 0;
        S.hbm = S.hbmTarget = 0;
        S.lift = S.liftTarget = 0;
        gpu.setHbmOpen(0);
        renderDetail();
      }
      stage.groundMul = 1;
      layoutCallouts();
    } else {
      stage.show('gpu');
      S.orbit.yaw = S.orbit.pitch = 0;
      snapRig();
      renderDetail();
    }
  }

  renderDetail();
  snapRig();

  return {
    state: S,
    update,
    post: layoutCallouts,
    setActive,
    /** The one staged moment: the assembled package holds for a beat, then lifts apart. */
    intro() {
      if (S.explodeTarget !== 0) return;
      if (reduced) {
        S.explode = S.explodeTarget = 1;
        return;
      }
      // eased at both ends, and slow enough to follow: the camera draws back in step with it
      introTween = gsap.to(S, { explodeTarget: 1, duration: 1.6, ease: 'power1.inOut', delay: 0.95, onComplete: () => (introTween = null) });
    },
  };
}
