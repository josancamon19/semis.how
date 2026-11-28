// ---------------------------------------------------------------------------------
// Notes in the margin. A phrase or a figure in a step's text
// can carry one: point at it (or tap it, or tab to it) and a small card appears
// beside the text with the one thing behind those words: a small chart, a few
// figures, a line of explanation and where it comes from. One idea to a card.
//
// This file is the mechanism and the small drawings the cards are made of. What
// each card says is in peeks.js.
// ---------------------------------------------------------------------------------
import { el, clamp } from '../lib/util.js';

let card;
let stub;
let active = null;
let pinned = false;
let timer = 0;
const narrow = () => window.innerWidth <= 860;

function close() {
  clearTimeout(timer);
  if (!active) return;
  active.classList.remove('is-on');
  active.setAttribute('aria-expanded', 'false');
  active = null;
  pinned = false;
  card.hidden = true;
  stub.hidden = true;
}
const later = () => {
  clearTimeout(timer);
  timer = setTimeout(close, 170);
};

function place() {
  if (!active) return;
  const r = active.getBoundingClientRect();
  if (r.bottom < 0 || r.top > window.innerHeight) return close();
  card.classList.toggle('is-sheet', narrow());
  if (narrow()) {
    // on a narrow screen there is no margin: the note comes up from the bottom
    stub.hidden = true;
    card.style.left = card.style.top = '';
    return;
  }
  // beside the column of text the words are in, level with them
  const col = active.closest('.col, .dt-card');
  const edge = col ? col.getBoundingClientRect().right : r.right;
  const w = card.offsetWidth;
  const h = card.offsetHeight;
  const x = Math.min(edge + 34, window.innerWidth - w - 12);
  const mid = r.top + r.height / 2;
  const y = clamp(mid - Math.min(h / 2, 84), 70, Math.max(70, window.innerHeight - h - 14));
  card.style.left = `${x}px`;
  card.style.top = `${y}px`;
  const reach = x - edge - 8;
  stub.hidden = reach < 6 || mid < y + 10 || mid > y + h - 10;
  stub.style.left = `${edge + 8}px`;
  stub.style.top = `${mid}px`;
  stub.style.width = `${reach}px`;
}

function ensure() {
  if (card) return;
  card = el('aside', { id: 'peek', role: 'dialog', hidden: true });
  stub = el('i', { id: 'peek-stub', 'aria-hidden': 'true', hidden: true });
  document.body.append(stub, card);
  card.addEventListener('pointerenter', () => clearTimeout(timer));
  card.addEventListener('pointerleave', () => !pinned && later());
  document.addEventListener('click', (e) => {
    if (active && !card.contains(e.target) && !active.contains(e.target)) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !active) return;
    const was = active;
    close();
    was.focus({ preventScroll: true });
    e.preventDefault();
  });
  window.addEventListener('scroll', place, { passive: true });
  window.addEventListener('resize', close);
}

function open(target, make, pin) {
  ensure();
  clearTimeout(timer);
  if (active !== target) {
    if (active) {
      active.classList.remove('is-on');
      active.setAttribute('aria-expanded', 'false');
    }
    active = target;
    target.classList.add('is-on');
    target.setAttribute('aria-expanded', 'true');
    const d = make();
    card.setAttribute('aria-label', d.title);
    card.classList.toggle('is-wide', !!d.wide);
    card.replaceChildren(
      el('button', { class: 'pk-x', type: 'button', 'aria-label': 'Close', onclick: close, text: '×' }),
      el('h3', { text: d.title }),
      ...d.body.filter(Boolean),
      ...(d.src ? [el('p', { class: 'pk-src' }, d.src.flatMap(([name, url], i) => [i ? ', ' : '', el('a', { href: url, target: '_blank', rel: 'noopener', text: name })]))] : [])
    );
    card.hidden = false;
  }
  pinned = pin;
  card.classList.toggle('is-pinned', pin);
  place();
}

/** Give an element a note: `make` returns { title, body: [nodes], src?: [[name, url]], wide? }. */
export function peek(target, make) {
  if (!target) return;
  target.classList.add('peek');
  target.setAttribute('aria-haspopup', 'dialog');
  target.setAttribute('aria-expanded', 'false');
  target.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && !narrow() && !pinned && open(target, make, false));
  target.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && !pinned && later());
  target.addEventListener('focus', () => target.matches(':focus-visible') && !pinned && open(target, make, false));
  target.addEventListener('blur', () => !pinned && later());
  target.addEventListener('click', (e) => {
    e.stopPropagation();
    if (active === target && pinned) close();
    else open(target, make, true);
  });
}

/** Turn the first run of these words inside `root` into something a note can hang on. */
export function phrase(root, words) {
  if (!root) return null;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const i = n.nodeValue.indexOf(words);
    if (i < 0 || n.parentElement.closest('button, summary, .readout, .who')) continue;
    const range = document.createRange();
    range.setStart(n, i);
    range.setEnd(n, i + words.length);
    const b = el('button', { type: 'button' });
    range.surroundContents(b);
    return b;
  }
  return null;
}

/** The figure in the row of a step's facts whose label starts this way. */
export function figure(root, label) {
  const row = [...(root?.querySelectorAll('.facts div, .dt-specs div') || [])].find((d) => d.querySelector('dt')?.textContent.startsWith(label));
  const dd = row?.querySelector('dd');
  if (!dd) return null;
  const b = el('button', { type: 'button', text: dd.textContent });
  dd.replaceChildren(b);
  return b;
}

/** One more row for a step's facts, returning its figure. (Not used at present.) */
export function addFact(root, label, value) {
  let list = root?.querySelector('.facts');
  if (!list && root) {
    list = el('dl', { class: 'facts' });
    (root.querySelector('.live') || root.querySelector('.neck') || root.lastElementChild).after(list);
  }
  if (!list) return null;
  const b = el('button', { type: 'button', text: value });
  list.append(el('div', {}, [el('dt', { text: label }), el('dd', {}, b)]));
  return b;
}

// ---------------------------------------------------------------------------------
// What a card is made of. Marks wear the page's purple; what is planned or forecast
// is a paler step of it; text stays in ink.
// ---------------------------------------------------------------------------------

export const p = (text) => el('p', { text });
export const cap = (text) => el('p', { class: 'pk-cap', text });
export const big = (figure, text) => el('p', { class: 'pk-big' }, [el('b', { text: figure }), el('span', { text })]);
export const rows = (items) => el('dl', { class: 'pk-rows' }, items.map(([k, v]) => el('div', {}, [el('dt', { text: k }), el('dd', { text: v })])));
export const key = (items) => el('p', { class: 'pk-key' }, items.map(([cls, text]) => el('span', { class: cls, text })));

/** Upright bars on one baseline, the figure on each cap: [label, height, text on the cap, 'plan'?]. */
export const cols = (items, max = Math.max(...items.map((r) => r[1] || 0))) =>
  el(
    'ol',
    { class: 'pk-cols', style: `--max:${max}` },
    items.map(([label, v, text, plan]) => el('li', { class: plan ? 'is-plan' : null, style: `--v:${v || 0}` }, [el('b', { text }), el('i', { 'aria-hidden': 'true' }), el('span', { text: label })]))
  );

/** Bars lying down, one to a line: [name, value, what it is, figure at the tip, 'plan'?, 'here'?]. */
export const bars = (items) => {
  const max = Math.max(...items.map((r) => r[1]));
  return el(
    'ul',
    { class: 'pk-bars' },
    items.map(([name, v, what, text, plan, here]) =>
      el('li', { class: [plan ? 'is-plan' : '', here ? 'is-here' : ''].join(' ').trim() || null }, [
        el('span', {}, [el('b', { text: name }), what ? ` ${what}` : '']),
        el('span', { class: 'pk-bar', style: `--v:${v};--max:${max}` }, [el('i', { 'aria-hidden': 'true' }), el('b', { text: text ?? String(v) })]),
      ])
    )
  );
};

/** A share of a whole, 0 to 100: [name, percent, what, 'plan'?, figure]. */
export const meter = (items) =>
  el(
    'ul',
    { class: 'pk-meter' },
    items.map(([name, pct, what, plan, text]) =>
      el('li', { class: plan ? 'is-plan' : null }, [el('span', {}, [el('b', { text: name }), what ? ` ${what}` : '']), el('em', { text: text ?? `${pct}%` }), el('i', { style: `--v:${pct}`, 'aria-hidden': 'true' })])
    )
  );

/** One whole cut in two. */
export const split = (pct, a, b) => [
  el('div', { class: 'pk-split', role: 'img', 'aria-label': `${a} ${pct}%, ${b} ${100 - pct}%` }, [el('span', { class: 'is-main', style: `--w:${pct}`, text: `${pct}%` }), el('span', { style: `--w:${100 - pct}`, text: `${100 - pct}%` })]),
  key([
    ['is-main', a],
    ['', b],
  ]),
];

/** A figure by month, as a line with its first and last values named: rows of ['YYYY-MM', value]. */
export function line(items, money = (v) => `$${v.toFixed(2)}`) {
  const W = 300;
  const H = 120;
  const L = 6;
  const R = 46;
  const T = 16;
  const B = 18;
  const n = items.length;
  const top = Math.max(...items.map((r) => r[1])) * 1.08;
  const x = (i) => L + (i / (n - 1)) * (W - L - R);
  const y = (v) => T + (1 - v / top) * (H - T - B);
  const d = items.map(([, v], i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const month = (ym) => `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+ym.slice(5) - 1]} ${ym.slice(0, 4)}`;
  const last = items[n - 1];
  return el('div', {
    class: 'pk-line',
    html: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${month(items[0][0])}: ${money(items[0][1])}. ${month(last[0])}: ${money(last[1])}."><line class="g" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/><path class="l" d="${d}"/><circle class="e" cx="${x(n - 1)}" cy="${y(last[1])}" r="4"/><text class="v" x="${x(n - 1) + 8}" y="${y(last[1]) + 4}">${money(last[1])}</text><text class="v" x="${x(0)}" y="${y(items[0][1]) - 8}">${money(items[0][1])}</text><text class="t" x="${x(0)}" y="${H - 4}">${month(items[0][0])}</text><text class="t" x="${x(n - 1)}" y="${H - 4}" text-anchor="end">${month(last[0])}</text></svg>`,
  });
}

const SI = '#5d6b7a';
const GATE = '#c9a13a';
const pic = (w, h, inner) => el('span', { class: 'pk-pic', 'aria-hidden': 'true', html: `<svg viewBox="0 0 ${w} ${h}">${inner}</svg>` });
const trio = (cls, items) => el('ol', { class: `pk-trio ${cls}`, style: `--n:${items.length}` }, items);

/** The three shapes a transistor has had, cut across the channel: [name, when, what the gate touches]. */
export function shapes(items) {
  const base = `<rect x="0" y="62" width="100" height="14" fill="${SI}"/>`;
  const drawn = [
    `${base}<rect x="24" y="42" width="52" height="20" fill="${GATE}"/><rect x="24" y="60" width="52" height="3.5" fill="#f5c518"/>`,
    `${base}<path d="M28 62V16H72V62Z" fill="${GATE}"/><rect x="44" y="26" width="12" height="36" fill="${SI}"/><path d="M44 62V26H56V62" fill="none" stroke="#f5c518" stroke-width="3.5"/>`,
    `${base}<rect x="22" y="12" width="56" height="50" fill="${GATE}"/>${[20, 34, 48].map((yy) => `<rect x="32" y="${yy}" width="36" height="7" fill="${SI}" stroke="#f5c518" stroke-width="3"/>`).join('')}`,
  ];
  return trio(
    '',
    items.map(([name, when, touch], i) => el('li', {}, [pic(100, 78, drawn[i]), el('b', { text: name }), el('span', { text: touch }), el('i', { text: when })]))
  );
}

/** Joins between two chips, seen from above, the same patch at each spacing: [name, micrometres apart, note]. */
export function pitches(items, patch = 120) {
  return trio(
    '',
    items.map(([name, um, noteText]) => {
      const n = Math.max(1, Math.floor(patch / um));
      const step = 96 / n;
      let dots = '';
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) dots += `<circle cx="${(2 + step * (i + 0.5)).toFixed(2)}" cy="${(2 + step * (j + 0.5)).toFixed(2)}" r="${Math.max(0.5, step * 0.28).toFixed(2)}"/>`;
      return el('li', {}, [pic(100, 100, `<rect x="1" y="1" width="98" height="98" fill="none" stroke="currentColor"/><g fill="${GATE}">${dots}</g>`), el('b', { text: name }), el('span', { text: `${(n * n).toLocaleString('en-US')} joins` }), el('i', { text: noteText })]);
    })
  );
}

/** Squares to one scale, for things that grow in area: [name, area, note]. */
export function areas(items) {
  const max = Math.max(...items.map((r) => r[1]));
  return trio(
    'is-foot',
    items.map(([name, a, noteText]) => {
      const side = Math.sqrt(a / max) * 96;
      return el('li', {}, [pic(100, 100, `<rect x="${(100 - side) / 2}" y="${98 - side}" width="${side}" height="${side}" fill="${SI}"/>`), el('b', { text: name }), el('i', { text: noteText })]);
    })
  );
}

/** Named things with a date and a sentence each: [name, when, text]. */
export const list = (items) => el('ol', { class: 'pk-list' }, items.map(([name, when, text]) => el('li', {}, [el('b', { text: name }), el('i', { text: when }), el('span', { text })])));
