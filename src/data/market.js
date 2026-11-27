// Market value, a stock-quote link and a map position for each company.
// PLACEHOLDER until the research lands: empty, and everything that reads it copes.

import { STAGES } from './companies.js';

export const MARKET_DATE = '';
export const MARKET = {};

/** "$4.5T", "$152B", "$8.4B", "$640M". Takes billions of US dollars. */
export function formatCap(bn) {
  if (bn == null) return null;
  if (bn >= 1000) return `$${(bn / 1000).toFixed(bn >= 10000 ? 1 : 2).replace(/\.?0+$/, '')}T`;
  if (bn >= 100) return `$${Math.round(bn)}B`;
  if (bn >= 10) return `$${bn.toFixed(1).replace(/\.0$/, '')}B`;
  if (bn >= 1) return `$${bn.toFixed(1)}B`;
  return `$${Math.round(bn * 1000)}M`;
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
