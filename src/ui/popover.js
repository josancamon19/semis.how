import { COMPANIES, COUNTRY_NAMES, CHECKED, STAGES } from '../data/companies.js';
import { URLS, SHARES, ALSO, formatShare, hostOf } from '../data/shares.js';
import { MARKET, formatCap, groupValue, groupNote } from '../data/market.js';
import { el } from '../lib/util.js';

let pop;
let anchor = null;

function close() {
  if (!pop || pop.hidden) return;
  pop.hidden = true;
  if (anchor) {
    anchor.setAttribute('aria-expanded', 'false');
    anchor = null;
  }
}

function place(target) {
  const r = target.getBoundingClientRect();
  const pw = pop.offsetWidth;
  const ph = pop.offsetHeight;
  const x = Math.min(window.innerWidth - pw - 12, Math.max(12, r.left));
  let y = r.bottom + 8;
  if (y + ph > window.innerHeight - 12) y = Math.max(12, r.top - ph - 8);
  pop.style.left = `${x}px`;
  pop.style.top = `${y}px`;
}

/** "$62.4 billion", "$4.52 trillion", "$640 million". Takes billions of US dollars. */
function spellMoney(bn) {
  if (bn >= 1000) return `$${(bn / 1000).toFixed(2).replace(/\.?0+$/, '')} trillion`;
  if (bn >= 1) return `$${bn >= 100 ? Math.round(bn) : bn.toFixed(1).replace(/\.0$/, '')} billion`;
  return `$${Math.round(bn * 1000)} million`;
}
const niceDate = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

const KIND_NOTE = {
  derived: 'Worked out from published figures.',
  estimate: 'An estimate.',
};

/** Every stage this company appears at, the one it was opened from first. */
function shareLines(id, stageId) {
  const rows = [];
  for (const s of STAGES) {
    const listed = s.companies.some(([cid]) => cid === id);
    const also = (s.also || []).includes(id);
    if (!listed && !also) continue;
    const group = SHARES[s.id];
    const row = listed ? group?.rows?.[id] : ALSO[id];
    rows.push({ stage: s, group, row, first: s.id === stageId });
  }
  rows.sort((a, b) => Number(b.first) - Number(a.first));
  const many = rows.length > 1;
  return rows.map(({ stage, group, row }) => {
    const figure = formatShare(row?.share);
    // a row with its own `of` already says what and when; otherwise use the stage's basis
    const of = row?.of || (group?.basis ? `${group.basis}${group.year ? `, ${group.year}` : ''}` : null);
    const lead = many ? `${stage.name}: ` : '';
    const cap = (t) => (many ? t : t[0].toUpperCase() + t.slice(1));
    let text;
    if (row?.share === 100 && of) text = `${lead}${cap('the only supplier')} of ${of}.`;
    else if (figure && of) text = `${lead}${cap('about')} ${figure} of ${of}.`;
    else if (of) text = `${lead}${cap('share')} of ${of}: no published figure.`;
    else text = `${lead}${cap('no')} published share figure.`;
    const extra = [row?.note, figure ? KIND_NOTE[row?.kind] : null].filter(Boolean).join(' ');
    const src = row?.source
      ? row.sourceUrl
        ? el('a', { href: row.sourceUrl, target: '_blank', rel: 'noopener noreferrer', text: row.source })
        : row.source
      : null;
    return el('p', { class: figure ? 'share-line' : 'share-line none' }, [
      text,
      extra ? ` ${extra}` : null,
      src ? el('cite', {}, [' Source: ', src, '.']) : null,
    ]);
  });
}

/**
 * What a private company is worth, as far as anyone has said: a valuation from a deal or
 * a funding round, and yearly sales where that is all there is. Each with its source.
 */
function privateLines(mk) {
  if (mk.cap != null) return [];
  const cite = (x) => {
    const urls = x.sources || (x.source ? [x.source] : []);
    if (!urls.length) return null;
    return el('cite', {}, [' Source: ', ...urls.flatMap((u, i) => [i ? ', ' : null, el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: hostOf(u) })]), '.']);
  };
  const tail = { market: '', raised: ' No valuation has been published.' };
  const v = mk.valuation;
  const s = mk.sales;
  const value = v
    ? el('p', { class: 'worth' }, [
        el('b', { text: `About ${spellMoney(v.usdBn)}` }),
        `, ${v.what} (${v.date}).${tail[v.kind] ?? ' Not a market price.'}${v.note ? ` ${v.note}` : ''}`,
        cite(v),
      ])
    : null;
  const sales = s ? el('p', { class: 'worth' }, [el('b', { text: `About ${spellMoney(s.usdBn)}` }), ` ${s.what}. Sales, not a valuation.`, cite(s)]) : null;
  return (mk.lead === 'sales' ? [sales, value] : [value, sales]).filter(Boolean);
}

export function openCompany(target, id, role, stageId) {
  const c = COMPANIES[id];
  if (!c) return;
  if (anchor === target) {
    close();
    return;
  }
  close();
  const listed = c.status === 'public';
  const url = SHARES[stageId]?.rows?.[id]?.url || URLS[id];
  const mk = MARKET[id] || {};
  // replaceChildren() would print a null as the word "null", so drop the empty lines first
  const nodes = [
    el('button', { class: 'x', 'aria-label': 'Close', onclick: () => close() }, '×'),
    el('h3', { text: c.name }),
    url
      ? el('p', { class: 'site' }, el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: hostOf(url) }))
      : null,
    el('p', { class: 'listing' }, [
      el('i', { class: 'mark', dataset: { status: c.status } }),
      listed ? 'Listed' : 'Privately held',
      listed
        ? mk.quote
          ? el('a', { class: 'ticker', href: mk.quote, target: '_blank', rel: 'noopener noreferrer', title: 'Open the live quote', text: c.listing })
          : el('span', { class: 'ticker', text: c.listing })
        : null,
    ]),
    mk.cap != null
      ? el('p', { class: 'worth' }, [
          el('b', { text: spellMoney(mk.cap) }),
          ` market value${mk.capDate ? `, at the close on ${niceDate(mk.capDate)}` : ''}.`,
          mk.capNote ? ` ${mk.capNote}` : null,
        ])
      : null,
    ...privateLines(mk),
    role ? el('p', { text: `${role}.` }) : null,
    ...shareLines(id, stageId),
    !listed && c.owner ? el('p', { text: `Owner: ${c.owner}${/[.!?]$/.test(c.owner) ? '' : '.'}` }) : null,
    c.note ? el('p', { text: c.note }) : null,
    el('p', { class: 'muted', text: `Based in ${/^(United|Netherlands)/.test(COUNTRY_NAMES[c.cc] || '') ? 'the ' : ''}${COUNTRY_NAMES[c.cc] || c.cc}. Checked ${CHECKED}.` }),
  ].filter(Boolean);
  pop.replaceChildren(...nodes);
  pop.hidden = false;
  anchor = target;
  target.setAttribute('aria-expanded', 'true');
  place(target);
}

/** A small button naming a company. Filled square: listed. Hollow: privately held. */
export function chip(id, role, stageId) {
  const c = COMPANIES[id];
  if (!c) return null;
  return el(
    'button',
    {
      class: 'chip',
      type: 'button',
      dataset: { status: c.status, cc: c.cc, id },
      'aria-expanded': 'false',
      title: c.status === 'public' ? `Listed: ${c.listing}` : 'Privately held',
      onclick: (e) => {
        e.stopPropagation();
        openCompany(e.currentTarget, id, role, stageId);
      },
    },
    c.name
  );
}

export function whoList(ids, label) {
  if (!ids || !ids.length) return [];
  const worth = groupValue(ids);
  return [
    label ? el('p', { class: 'who-label', text: label }) : null,
    el(
      'ul',
      { class: 'who' },
      ids.map((id) => el('li', {}, chip(id)))
    ),
    // how much money this group of companies represents, to weigh one step against another
    worth.n
      ? el('p', { class: 'who-total', title: 'Whole companies are counted, not only their part in this step.' }, [
          el('b', { text: formatCap(worth.total) }),
          ` combined market value${groupNote(worth)}`,
        ])
      : null,
  ].filter(Boolean);
}

export function initPopover() {
  pop = document.getElementById('popover');
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !pop.hidden) {
      const a = anchor;
      close();
      a?.focus();
      e.preventDefault();
    }
  });
  document.addEventListener('click', (e) => {
    if (!pop.hidden && !pop.contains(e.target)) close();
  });
  let lastY = window.scrollY;
  window.addEventListener(
    'scroll',
    () => {
      if (Math.abs(window.scrollY - lastY) > 80) close();
      if (pop.hidden) lastY = window.scrollY;
    },
    { passive: true }
  );
  window.addEventListener('resize', close);
}

export const popoverOpen = () => pop && !pop.hidden;
