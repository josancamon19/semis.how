import { defineConfig } from 'vite';
import { STEPS } from './src/data/story.js';
import { COMPANIES, STAGES, MONEY, COUNTRY_NAMES, PARTIES_INTRO } from './src/data/companies.js';
import { PARTS, PART_ORDER, LEVELS, BLOCKS, TRANSISTOR, TRANSISTOR_ORDER } from './src/data/parts.js';
import { WAFER_TEXT, SCANNER_TEXT, PATTERN_TEXT, ZOOM_TEXT, SWITCH_TEXT, SITE_TEXT } from './src/data/readouts.js';

const SITE = 'https://semis.how';

// ---------------------------------------------------------------------------------
// The page builds its text with JavaScript, beside 3D scenes that need WebGL. A search
// engine's crawler may run neither, so the same words are written into index.html here,
// when the site is built: every step of the journey, every part of the GPU, every stage
// and company. The scripts take this copy away once the real page is up (see main.js).
// If they cannot run, it stays, and the page is still readable.
// ---------------------------------------------------------------------------------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const p = (t, cls) => `<p${cls ? ` class="${cls}"` : ''}>${esc(t)}</p>`;
const paras = (list) => (list || []).map((t) => p(t)).join('');
const facts = (rows) => (rows?.length ? `<dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '');
// a label such as "Largest smelters. Point at one to find it." keeps only what it names
const names = (ids, label) => (ids?.length ? p(`${label.split('. ')[0].replace(/\.$/, '')}: ${ids.map((id) => COMPANIES[id].name).join(', ')}.`) : '');
const phases = (list) => list.map(([h, t]) => `${h ? `<h3>${esc(h)}</h3>` : ''}${p(t)}`).join('');

// what each long step says as it is scrolled through, in order
const READOUTS = {
  wafer: Object.values(WAFER_TEXT).map(([h, t]) => [h || 'Melt it', t]),
  scanner: Object.values(SCANNER_TEXT),
  pattern: [PATTERN_TEXT.die, ...ZOOM_TEXT.map(([, t]) => [null, t]), PATTERN_TEXT.flat, PATTERN_TEXT.stack, ['Each drawing becomes a layer', PATTERN_TEXT.build[1]], PATTERN_TEXT.built],
  switch: Object.values(SWITCH_TEXT),
  site: Object.values(SITE_TEXT),
};

function stepHtml(s, i) {
  const no = String(i + 1).padStart(2, '0');
  return [
    `<article id="pre-${s.id}">`,
    `<p class="num"><b>${no}</b> ${esc(s.place)}</p>`,
    `<h2>${esc(s.title)}</h2>`,
    paras(s.body),
    s.neck ? p(`Bottleneck ${s.neck.n}: ${s.neck.text}`) : '',
    s.purity ? `<ul>${s.purity.map(([name, pct, words]) => `<li>${esc(name)}: ${esc(pct)} (${esc(words)})</li>`).join('')}</ul>${s.purityNote ? p(s.purityNote) : ''}` : '',
    s.compare ? `<table><tr><td></td>${s.compare.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${s.compare.rows.map(([k, ...v]) => `<tr><th>${esc(k)}</th>${v.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>` : '',
    READOUTS[s.readout] ? phases(READOUTS[s.readout]) : '',
    s.talk ? p(`${s.talk.askLabel}: “${s.talk.ask}” ${s.talk.sayLabel}: “${s.talk.tokens.join('')}”`) : '',
    facts(s.facts),
    s.analogy ? p(s.analogy) : '',
    s.link ? `<p><a href="${esc(s.link.href)}">${esc(s.link.label)}: ${esc(s.link.site)}</a></p>` : '',
    [].concat(s.more || []).map((m) => `<h3>${esc(m.label)}</h3>${paras(m.body)}`).join(''),
    names(s.who, s.whoLabel || ''),
    names(s.who2, s.who2Label || ''),
    s.note ? p(s.note, 'src') : '',
    '</article>',
  ].join('');
}

const journeyHtml = () => `<div class="prerender">${STEPS.map(stepHtml).join('')}</div>`;

function partsHtml() {
  const entry = (d) => `<h3>${esc(d.title)}</h3>${d.what ? p(d.what) : ''}${paras(d.body)}${facts(d.facts)}${names(d.who, d.whoLabel || '')}`;
  return [
    '<div class="prerender"><section>',
    '<h2>The GPU, layer by layer</h2>',
    PART_ORDER.map((id) => entry(PARTS[id])).join(''),
    `<h2>${esc(LEVELS.die.title)}</h2>${p(LEVELS.die.what)}${paras(LEVELS.die.body)}`,
    Object.values(BLOCKS).map(entry).join(''),
    `<h2>${esc(LEVELS.hbm.title)}</h2>${p(LEVELS.hbm.what)}${paras(LEVELS.hbm.body)}${facts(LEVELS.hbm.facts)}`,
    `<h2>${esc(LEVELS.transistor.title)}</h2>${p(LEVELS.transistor.what)}${paras(LEVELS.transistor.body)}`,
    TRANSISTOR_ORDER.map((id) => entry(TRANSISTOR[id])).join(''),
    '</section></div>',
  ].join('');
}

function partiesHtml() {
  const company = ([id, role]) => {
    const c = COMPANIES[id];
    const held = c.status === 'public' ? `Listed: ${c.listing}` : `Privately held${c.owner ? `: ${c.owner.replace(/\.$/, '')}` : ''}`;
    return `<li><b>${esc(c.name)}</b> (${esc(COUNTRY_NAMES[c.cc] || c.cc)})${role ? `. ${esc(role)}` : ''}. ${esc(held)}.</li>`;
  };
  return [
    '<div class="prerender">',
    `<h2>Who makes it</h2>${p(PARTIES_INTRO)}`,
    STAGES.map(
      (s) =>
        `<section id="pre-stage-${s.id}"><h3>${esc(s.name)}</h3>${p(s.what)}<ul>${s.companies.map(company).join('')}</ul>${s.also ? names(s.also, s.alsoLabel || 'Also') : ''}${s.narrow ? p(s.narrow) : ''}${s.caution ? p(s.caution) : ''}</section>`
    ).join(''),
    `<section><h3>Who keeps the money</h3>${MONEY.map((m) => `<p><b>${esc(m.figure)}</b> ${esc(m.text)}</p>`).join('')}</section>`,
    '</div>',
  ].join('');
}

function seo() {
  const built = new Date().toISOString().slice(0, 10);
  return {
    name: 'semis-seo',
    transformIndexHtml(html, ctx) {
      // The three typefaces the first screen is set in are fetched straight away, so the
      // headline does not appear in a stand-in face and then change. (Built site only.)
      const fonts = Object.keys(ctx.bundle || {}).filter((f) => /-latin-wght-normal-[\w-]+\.woff2$/.test(f));
      const preload = fonts.map((f) => `<link rel="preload" href="/${f}" as="font" type="font/woff2" crossorigin />`).join('\n    ');
      return html
        .replace('<!--prerender:parts-->', partsHtml())
        .replace('<!--prerender:journey-->', journeyHtml())
        .replace('<!--prerender:parties-->', partiesHtml())
        .replace('<!--preload:fonts-->', preload)
        .replaceAll('__BUILD_DATE__', built);
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${SITE}/</loc>\n    <lastmod>${built}</lastmod>\n  </url>\n</urlset>\n`,
      });
    },
  };
}

export default defineConfig({ plugins: [seo()] });
