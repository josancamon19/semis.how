// Helpers for reading the market data: what a company is worth, what a group of them
// is worth together, and where to pin one on the globe.

import { STAGES } from './companies.js';
import { MARKET, MARKET_DATE } from './market-data.js';

export { MARKET, MARKET_DATE };

/** "$4.5T", "$152B", "$8.4B", "$640M". Takes billions of US dollars. */
export function formatCap(bn) {
  if (bn == null) return null;
  if (bn >= 1000) return `$${(bn / 1000).toFixed(bn >= 10000 ? 1 : 2).replace(/\.?0+$/, '')}T`;
  if (bn >= 100) return `$${Math.round(bn)}B`;
  if (bn >= 1) return `$${bn.toFixed(1).replace(/\.0$/, '')}B`;
  return `$${Math.round(bn * 1000)}M`;
}

/**
 * What a group of companies is worth together. Only listed companies have a market
 * value, so `n` says how many of the `count` named were added up.
 */
export function groupValue(ids) {
  const seen = new Set();
  let total = 0;
  let n = 0;
  for (const id of ids || []) {
    if (seen.has(id)) continue;
    seen.add(id);
    const cap = MARKET[id]?.cap;
    if (cap != null) {
      total += cap;
      n++;
    }
  }
  return { total, n, count: seen.size };
}

/**
 * The one figure to print beside a private company: its latest valuation, or its yearly
 * sales where that is the better guide. Nothing for a listed company.
 */
export function privateFigure(m) {
  if (!m || m.cap != null) return null;
  const { valuation: v, sales: s } = m;
  if (s && (!v || m.lead === 'sales')) return { text: `sales ${formatCap(s.usdBn)}`, title: `About ${formatCap(s.usdBn)} ${s.what}` };
  if (!v) return null;
  const word = { book: 'book value', raised: 'raised' }[v.kind] || 'valued';
  return { text: `${word} ${formatCap(v.usdBn)}`, title: `${v.what}, ${v.date}` };
}

/** "of the 4 listed", or nothing when every company in the group is counted. */
export function groupNote({ n, count }) {
  if (n === count) return '';
  return n === 1 ? ' (the one listed)' : ` (the ${n} listed)`;
}

/** Where to pin a company: its site for the stage this step is about, else its main one. */
export function placeFor(id, stepId) {
  const m = MARKET[id];
  if (!m) return null;
  if (m.places && stepId) {
    for (const s of STAGES) {
      if (s.step !== stepId) continue;
      if (m.places[s.id] && (s.companies.some(([cid]) => cid === id) || (s.also || []).includes(id))) return m.places[s.id];
    }
  }
  return m.place || null;
}
