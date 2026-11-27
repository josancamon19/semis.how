import { STAGES, LINKS, MONEY, COMPANIES, COUNTRY_NAMES, PARTIES_INTRO } from '../data/companies.js';
import { STEPS } from '../data/story.js';
import { URLS, SHARES, formatShare, shareValue, hostOf } from '../data/shares.js';
import { MARKET, MARKET_DATE, formatCap, groupValue, groupNote, privateFigure } from '../data/market.js';
import { el } from '../lib/util.js';
import { openCompany, chip } from './popover.js';

const NS = 'http://www.w3.org/2000/svg';
const FILTER = ['TW', 'JP', 'KR', 'NL', 'DE', 'US', 'CN'];

// What to call a company where its full name will not fit inside its block of a bar.
const SHORT = {
  amat: 'Applied',
  lam: 'Lam',
  tel: 'TEL',
  siemens: 'Siemens',
  samsung: 'Samsung',
  foxconn: 'Foxconn',
  ase: 'ASE',
  shinetsu: 'Shin-Etsu',
  mitsuikinzoku: 'Mitsui',
  mgc: 'MGC',
  kantodenka: 'Kanto Denka',
  wacker: 'Wacker',
  hoshine: 'Hoshine',
  nanya: 'Nan Ya',
  peric: 'Peric',
};

const shortListing = (c) =>
  c.status === 'public'
    ? c.listing
        .split(',')
        .map((s) => s.split(':').pop().trim())
        .join(' / ')
    : 'private';

/**
 * Who makes it: every stage of the chain with its leading companies, laid out as a
 * funnel that converges on one package.
 */
export function createParties() {
  const root = document.getElementById('parties');
  const stageName = Object.fromEntries(STAGES.map((s) => [s.id, s.name]));
  const stepNo = (id) => String(STEPS.findIndex((s) => s.id === id) + 1).padStart(2, '0');

  const filter = el(
    'div',
    { class: 'filter', role: 'group', 'aria-label': 'Highlight companies by country' },
    [
      el('span', { text: 'Highlight' }),
      ...FILTER.map((cc) =>
        el('button', { type: 'button', 'aria-pressed': 'false', dataset: { cc }, text: COUNTRY_NAMES[cc] })
      ),
    ]
  );

  const head = el('div', { class: 'p-head' }, [
    el('h2', { text: 'Who makes it' }),
    el('p', {
      class: 'lede',
      text: PARTIES_INTRO,
    }),
    el('div', { class: 'legend' }, [
      el('span', {}, [el('i', { class: 'mark', dataset: { status: 'public' } }), 'Listed on a stock exchange']),
      el('span', {}, [el('i', { class: 'mark', dataset: { status: 'private' } }), 'Privately held. Shown with its latest valuation, or yearly sales where there is none']),
      el('span', {}, [el('i', { class: 'bar-key' }), 'Rough share of the world at that step']),
      el('span', {}, [el('b', { class: 'cap-key', text: '$69B' }), `Market value at ${MARKET_DATE}. The ticker beside it opens the live quote`]),
      el('span', {}, [el('b', { class: 'tight', text: 'Tight step 1' }), 'The steps that bind first, in order']),
    ]),
    filter,
  ]);

  const funnel = el('div', { class: 'funnel' });
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'links');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML =
    '<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#14171a" stroke="none"/></marker></defs>';
  funnel.append(svg);

  const cards = {};
  for (const s of STAGES) {
    const feeds = LINKS.filter((l) => l.from === s.id).map((l) => stageName[l.to]);
    const group = SHARES[s.id];
    const worth = groupValue(s.companies.map(([id]) => id));
    const rows = el(
      'ul',
      { class: 'rows' },
      s.companies.map(([id, role]) => {
        const c = COMPANIES[id];
        const row = group?.rows?.[id];
        const figure = formatShare(row?.share);
        const url = row?.url || URLS[id];
        const mk = MARKET[id] || {};
        const cap = formatCap(mk.cap);
        const priv = privateFigure(mk);
        // each row is one bar of a bar chart: its length is the company's share of the world
        return el('li', { class: 'row', dataset: { cc: c.cc, status: c.status }, style: `--share:${Math.min(100, shareValue(row?.share))}%` }, [
          el(
            'button',
            {
              class: 'row-main',
              type: 'button',
              'aria-expanded': 'false',
              'aria-label': `${c.name}${figure ? `, about ${figure}` : ''}. Details`,
              onclick: (e) => {
                e.stopPropagation();
                openCompany(e.currentTarget, id, role, s.id);
              },
            },
            [
              el('i', { class: 'mark', dataset: { status: c.status } }),
              el('span', { class: 'name', text: c.name }),
              figure ? el('span', { class: 'share', text: figure }) : el('span', { class: 'share none', text: 'no figure' }),
            ]
          ),
          el('span', { class: 'row-meta' }, [
            el('span', { class: 'cc', text: c.cc, title: COUNTRY_NAMES[c.cc] }),
            mk.quote
              ? el('a', { class: 'tick', href: mk.quote, target: '_blank', rel: 'noopener noreferrer', title: `${c.listing}: open the live quote`, text: shortListing(c) })
              : el('span', { class: 'tick', text: shortListing(c) }),
            cap ? el('span', { class: 'cap', title: `Market value${mk.capDate ? ` at the close on ${mk.capDate}` : ''}`, text: cap }) : null,
            priv ? el('span', { class: 'cap', title: priv.title, text: priv.text }) : null,
            row?.of ? el('span', { class: 'of', text: `of ${row.of}` }) : null,
            row?.extra ? el('span', { class: 'of', text: row.extra }) : null,
            url ? el('a', { class: 'site', href: url, target: '_blank', rel: 'noopener noreferrer', text: hostOf(url) }) : null,
          ]),
          el('i', { class: 'bar', 'aria-hidden': 'true' }),
        ]);
      })
    );
    if (group?.combined) {
      const c = group.combined;
      rows.prepend(
        el('li', { class: 'row combined', style: `--share:${shareValue(c.share)}%` }, [
          el('span', { class: 'row-main' }, [el('span', { class: 'name', text: c.label }), el('span', { class: 'share', text: formatShare(c.share) })]),
          el('i', { class: 'bar', 'aria-hidden': 'true' }),
        ])
      );
    }
    const card = el(
      'section',
      {
        class: `stage${s.span ? ' wide' : ''}`,
        id: `stage-${s.id}`,
        dataset: { id: s.id },
        style: `grid-column:${s.col}${s.span ? ` / span ${s.span}` : ''};grid-row:${s.row}`,
      },
      [
        el('header', {}, [
          el('h3', { text: s.name }),
          s.tight ? el('b', { class: 'tight', text: `Tight step ${s.tight}${s.tightNote ? `, ${s.tightNote}` : ''}` }) : null,
        ]),
        el('p', { class: 'what', text: s.what }),
        worth.n
          ? el('p', { class: 'total' }, [el('b', { text: formatCap(worth.total) }), ` combined market value${groupNote(worth)}`])
          : null,
        group?.basis
          ? el('p', { class: 'basis', text: `Rough share of ${group.basis}${group.year ? `, ${group.year}` : ''}` })
          : null,
        rows,
        group?.caveat ? el('p', { class: 'share-caveat', text: group.caveat }) : null,
        s.also
          ? el('div', { class: 'also' }, [el('span', { text: `${s.alsoLabel}:` }), ...s.also.map((id) => chip(id, null, s.id))])
          : null,
        s.narrow ? el('p', { class: 'narrow', text: s.narrow }) : null,
        s.caution ? el('p', { class: 'caution', text: s.caution }) : null,
        el('p', { class: 'foot' }, [
          feeds.length ? el('span', { class: 'feeds', text: `Feeds: ${feeds.join(', ')}` }) : null,
          s.step ? el('a', { href: `#step-${s.step}`, text: `Step ${stepNo(s.step)} of the journey` }) : null,
        ]),
      ]
    );
    cards[s.id] = card;
    funnel.append(card);
  }

  // Where the stages stack in a single column, they go in the order material moves:
  // everything a stage is fed by comes before it.
  const flow = [];
  const visit = (id) => {
    if (flow.includes(id)) return;
    for (const l of LINKS) if (l.to === id) visit(l.from);
    flow.push(id);
  };
  for (const s of [...STAGES].reverse()) visit(s.id);
  flow.forEach((id, i) => cards[id].style.setProperty('--flow', i));

  for (const m of MONEY) {
    funnel.append(
      el('aside', { class: 'money', style: `grid-column:${m.col};grid-row:${m.row}` }, [
        el('b', { text: m.figure }),
        el('p', { text: m.text }),
      ])
    );
  }

  // Which stages carry the most market value. One bar per stage, largest first, and each
  // block in a bar is one company, so it is plain who is being added up. It comes after
  // the diagram, as its own part of the page: the heading, key and filter above belong
  // to the diagram alone.
  // Chip designers and data centers are left out: they are the customers of the chain,
  // and at $11 trillion each they would flatten every other bar.
  const LEFT_OUT = new Set(['design', 'buyers']);
  // Foundry and packaging are mostly the same companies, so they share one bar. Counted
  // apart, TSMC, Samsung and Intel would each be added up twice.
  const TOGETHER = [{ ids: ['foundry', 'packaging'], what: 'Prints the dies, then joins dies and memory into one package. Mostly the same companies do both.' }];
  const bars = [];
  for (const s of STAGES) {
    if (LEFT_OUT.has(s.id)) continue;
    const joined = TOGETHER.find((t) => t.ids.includes(s.id));
    if (joined && joined.ids[0] !== s.id) continue; // already in the bar its partner started
    const stages = joined ? joined.ids.map((id) => STAGES.find((x) => x.id === id)) : [s];
    // every company once, under the first of these stages it appears in
    const members = [];
    for (const st of stages) {
      for (const [id, role] of st.companies) {
        if (!members.some((m) => m.id === id)) members.push({ id, role, stage: st.id, c: COMPANIES[id], cap: MARKET[id]?.cap });
      }
    }
    members.sort((p, q) => (q.cap ?? -1) - (p.cap ?? -1));
    bars.push({ stages, what: joined ? joined.what : s.what, members, worth: groupValue(members.map((m) => m.id)) });
  }
  const ranked = bars.filter((b) => b.worth.n).sort((a, b) => b.worth.total - a.worth.total);
  const top = ranked.length ? ranked[0].worth.total : 1;
  const lower = (t) => t[0].toLowerCase() + t.slice(1);
  const point = (seg, on) => seg.closest('li').querySelector(`.vcos [data-id="${seg.dataset.id}"]`)?.classList.toggle('is-hot', on);
  const chart = ranked.length
    ? el('div', { class: 'value' }, [
        el('h2', { text: 'Where the market value sits' }),
        el('p', {
          class: 'value-note',
          text: 'Each bar adds up what the stock market says the listed companies at one stage are worth. Each block in a bar is one company, named underneath. Biggest stage first.',
        }),
        el(
          'ol',
          { class: 'value-rows' },
          ranked.map(({ stages, what, members, worth }) => {
            const listed = members.filter((m) => m.cap != null);
            const unlisted = members.filter((m) => m.cap == null);
            return el('li', {}, [
              el('div', { class: 'vname' }, [
                // "Foundry and packaging": each name goes to its own stage in the diagram
                el(
                  'b',
                  { class: 'vtitle' },
                  stages.flatMap((st, i) => [i ? ' and ' : null, el('a', { href: `#stage-${st.id}`, text: i ? lower(st.name) : st.name })])
                ),
                el('span', { text: what }),
              ]),
              el(
                'div',
                { class: 'vtrack' },
                el(
                  'div',
                  { class: 'vstack', style: `width:${Math.max(0.4, (worth.total / top) * 100).toFixed(2)}%` },
                  listed.map((m) =>
                    el(
                      'button',
                      {
                        class: 'vseg',
                        type: 'button',
                        style: `flex:${m.cap} 1 0`,
                        title: `${m.c.name}: ${formatCap(m.cap)}`,
                        'aria-label': `${m.c.name}, ${formatCap(m.cap)}`,
                        'aria-expanded': 'false',
                        dataset: { id: m.id },
                        onclick: (e) => {
                          e.stopPropagation();
                          openCompany(e.currentTarget, m.id, m.role, m.stage);
                        },
                        // a block too small to carry its name lights the name up underneath
                        onmouseenter: (e) => point(e.currentTarget, true),
                        onmouseleave: (e) => point(e.currentTarget, false),
                        onfocus: (e) => point(e.currentTarget, true),
                        onblur: (e) => point(e.currentTarget, false),
                      },
                      el('span', { text: m.c.name, dataset: { full: m.c.name, short: SHORT[m.id] || '' } })
                    )
                  )
                )
              ),
              el('b', { class: 'vtotal', text: formatCap(worth.total) }),
              el('p', { class: 'vcos' }, [
                ...listed.flatMap((m, i) => [i ? ', ' : null, el('span', { dataset: { id: m.id }, text: `${m.c.name} ${formatCap(m.cap)}` })]),
                unlisted.length ? `. Not listed, so not counted: ${unlisted.map((m) => m.c.name).join(', ')}` : '',
                '.',
              ]),
            ]);
          })
        ),
        el('p', {
          class: 'value-note small',
          text: `Values at ${MARKET_DATE}. Foundry and packaging share a bar because mostly the same companies do both, and each is counted once. Whole companies are counted, so Samsung appears in full under memory as well. Chip designers and data centers, the customers of this chain, are left out. Size is not the same as leverage: set these bars against the share bars above, where a small stage with one supplier stands out.`,
        }),
      ])
    : null;

  root.append(...[head, funnel, chart].filter(Boolean));
  requestAnimationFrame(fitSegments);
  document.fonts?.ready.then(fitSegments);

  // ---------- flow lines ----------
  const paths = LINKS.map((l) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('marker-end', 'url(#arrow)');
    svg.append(p);
    return { ...l, p };
  });

  /**
   * Each block carries its company's name if it fits, on two lines if need be; a shorter
   * name if that fits; otherwise none, and the list underneath names it.
   */
  function fitSegments() {
    for (const seg of root.querySelectorAll('.vseg')) {
      const label = seg.firstElementChild;
      const fits = () => label.offsetWidth <= seg.clientWidth && label.offsetHeight <= seg.clientHeight;
      seg.classList.remove('is-tight');
      label.textContent = label.dataset.full;
      if (!fits() && label.dataset.short) label.textContent = label.dataset.short;
      seg.classList.toggle('is-tight', !fits());
    }
  }

  function layout() {
    fitSegments();
    const base = funnel.getBoundingClientRect();
    if (getComputedStyle(svg).display === 'none') return;
    for (const l of paths) {
      const a = cards[l.from].getBoundingClientRect();
      const b = cards[l.to].getBoundingClientRect();
      const sx = a.left - base.left + a.width * (l.sx ?? 0.5);
      const sy = a.bottom - base.top;
      let tx = b.left - base.left + b.width * (l.tx ?? 0.5);
      // a line that can drop straight down does
      if (!l.via && sx > b.left - base.left + 14 && sx < b.right - base.left - 14) tx = sx;
      const ty = b.top - base.top - 3;
      let d;
      if (Math.abs(sx - tx) < 2) d = `M${sx} ${sy} L${tx} ${ty}`;
      else {
        const my = l.via === 'high' ? sy + 18 : l.via === 'low' ? ty - 18 : (sy + ty) / 2;
        const dir = Math.sign(tx - sx);
        const r = Math.min(12, Math.abs(tx - sx) / 2);
        d = `M${sx} ${sy} L${sx} ${my - r} Q${sx} ${my} ${sx + dir * r} ${my} L${tx - dir * r} ${my} Q${tx} ${my} ${tx} ${my + r} L${tx} ${ty}`;
      }
      l.p.setAttribute('d', d);
      const len = l.p.getTotalLength();
      l.p.style.setProperty('--len', len.toFixed(0));
      l.p.style.setProperty('--delay', `${((cards[l.to].getBoundingClientRect().top - base.top) / Math.max(1, base.height)) * 1.4}s`);
    }
  }

  // ---------- interactions ----------
  const trace = (id) => {
    funnel.classList.toggle('is-tracing', !!id);
    for (const l of paths) l.p.classList.toggle('is-hot', !!id && (l.from === id || l.to === id));
    for (const [cid, card] of Object.entries(cards)) {
      card.classList.toggle('is-linked', !!id && (cid === id || paths.some((l) => (l.from === id && l.to === cid) || (l.to === id && l.from === cid))));
    }
  };
  for (const [id, card] of Object.entries(cards)) {
    card.addEventListener('mouseenter', () => trace(id));
    card.addEventListener('mouseleave', () => trace(null));
    card.addEventListener('focusin', () => trace(id));
    card.addEventListener('focusout', () => trace(null));
  }

  filter.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const on = b.getAttribute('aria-pressed') !== 'true';
    for (const other of filter.querySelectorAll('button')) other.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-pressed', String(on));
    const cc = on ? b.dataset.cc : '';
    if (cc) funnel.dataset.cc = cc;
    else delete funnel.dataset.cc;
    for (const row of funnel.querySelectorAll('.row, .also .chip')) row.toggleAttribute('data-on', !!cc && row.dataset.cc === cc);
  });

  new IntersectionObserver(
    (entries, obs) => {
      if (entries.some((e) => e.isIntersecting)) {
        layout();
        funnel.classList.add('is-in');
        obs.disconnect();
      }
    },
    { rootMargin: '0px 0px -25% 0px' }
  ).observe(funnel);
  new ResizeObserver(layout).observe(funnel);

  return { layout };
}
