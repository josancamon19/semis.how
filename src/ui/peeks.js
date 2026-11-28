// ---------------------------------------------------------------------------------
// What each note in the margin says, and which words in which
// step it hangs on (the mechanism is peek.js; the figures are in data/fleet.js,
// memory.js, packaging.js and nodes.js). Each note is one idea: one small chart or a
// few figures, and a line saying what it shows.
// ---------------------------------------------------------------------------------
import { el } from '../lib/util.js';
import { peek, phrase, figure, p, cap, big, rows, key, cols, bars, meter, split, line, shapes, pitches, areas, list } from './peek.js';
import * as F from '../data/fleet.js';
import * as M from '../data/memory.js';
import * as K from '../data/packaging.js';
import * as N from '../data/nodes.js';

const rest = (id) => document.querySelector(`#step-${id} .rest`);
const h = (text) => el('p', { class: 'pk-h', text });
const yy = (year) => `’${String(year).slice(2)}`;
/** the entries of a list of sources whose names start with any of these */
const from = (sources, ...names) => sources.filter(([n]) => names.some((x) => n.startsWith(x)));

function scanner() {
  const s = rest('scanner');
  peek(phrase(s, 'One company'), () => ({
    title: 'ASML, in 2025',
    body: [
      rows(F.ASML.slice(0, 4)),
      h('Left of every 100 in sales, after the cost of making the product'),
      meter([
        ['ASML', 52.8, ''],
        ['TSMC', 59.9, 'its biggest customer'],
      ]),
    ],
    src: from(F.SOURCES, 'ASML, 2025', 'Focus Taiwan'),
  }));
  peek(phrase(s, 'about 70 a year'), () => ({
    title: 'Every one ever sold',
    body: [
      big(String(F.SOLD.reduce((a, [, n]) => a + n, 0)), 'EUV machines sold from 2016 to 2025. All of them by ASML.'),
      cols([...F.SOLD.map(([y, n]) => [yy(y), n, String(n)]), ...F.PLANNED.map(([y, n]) => [yy(y), n, `${n}+`, 'plan'])]),
      key([
        ['is-main', 'Sold'],
        ['is-plan', 'The least ASML says it will ship'],
      ]),
      cap('Counted in the year ASML books the sale, which can trail delivery by months.'),
    ],
    src: from(F.SOURCES, 'ASML, 2025', 'ASML, Q4 2023', 'Seoul Economic'),
  }));
  peek(phrase(s, 'waits its turn'), () => ({
    title: 'Who has them',
    body: [
      ...split(F.SHARE.tsmc, 'TSMC', 'Samsung, Intel, SK hynix and Micron together'),
      rows([
        ['TSMC, mid-2024, one estimate', 'about 130'],
        ['SK hynix, late 2025', 'about 20'],
        ['In China', 'none'],
      ]),
      cap('TSMC is the only owner that gives a number: its share of all those installed, for 2023.'),
    ],
    src: from(F.SOURCES, 'AnandTech, TSMC', 'TrendForce, SK hynix'),
  }));
  peek(figure(s, 'Needed per gigawatt'), () => ({
    title: 'What that caps',
    body: [p('About 70 machines a year, at 3.5 for each gigawatt, equip about 20 gigawatts of new AI chips a year, however many fabs are built.'), h('What is short now'), rows(F.SHORT), cap('The machines are the ceiling. What binds first, by SemiAnalysis’s account, is memory and TSMC’s 3 nm wafers.')],
    src: from(F.SOURCES, 'Reuters'),
  }));
  peek(figure(s, 'One machine costs'), () => ({
    title: 'What the money buys',
    body: [
      bars(F.MODELS.flatMap((g) => g.rows.map(([name, year, wph, plan]) => [name, wph, `${g.group === 'High-NA' ? 'High-NA, ' : ''}${year}`, String(wph), plan]))),
      cap('Wafers printed an hour, model by model. High-NA machines draw finer lines, more slowly, and cost about twice as much.'),
    ],
    src: from(F.SOURCES, 'ASML, EUV systems', 'Tom’s Hardware, the roadmap'),
  }));
  peek(phrase(s, 'processors at 5 nanometres and finer'), () => ({
    title: 'How much of a chip it prints',
    body: [bars(F.LAYERS.map(([name, n, what, label]) => [name, n, what, label ?? String(n)])), cap('Layers printed with EUV in one chip. Most chips use none.')],
    src: from(F.SOURCES, 'Tom’s Hardware, EUV layers', 'TrendForce, EUV layers'),
  }));
}

function memory() {
  const s = rest('memory');
  const mini = (title, series) => el('div', {}, [el('h5', { text: title }), cols(series.map(([year, m, plan]) => [yy(year), m == null ? 0 : m - 1, m == null ? '?' : `${m}×`, plan]), 3)]);
  peek(phrase(s, 'Three companies make it'), () => ({
    title: 'Demand outruns them',
    wide: true,
    body: [
      el('div', { class: 'pk-multi' }, [mini('AI computing sold', M.GROWTH.compute), mini('HBM made', M.GROWTH.hbm), mini('All memory made', M.GROWTH.dram)]),
      key([
        ['is-main', 'Counted or estimated'],
        ['is-plan', 'Forecast'],
      ]),
      cap('Growth over the year before. The bar is the increase, so no growth would be no bar. HBM keeps up only by taking wafers from all other memory, and SemiAnalysis expects its supply to grow just 27% in 2027.'),
    ],
    src: from(M.SOURCES, 'Epoch AI, computing', 'TrendForce, HBM in 2027', 'Micron, September'),
  }));
  peek(phrase(s, 'already sold'), () => ({
    title: 'Sold out, and rationed',
    body: [rows(M.SHORT.slice(1, 4)), h('Memory on one GPU'), bars(M.PER_GPU.map(([name, gb, , label, plan]) => [name, gb, '', label, plan])), cap('Nvidia’s 2027 GPU was shown with 1 TB. Half of the cut is a smaller package, two dies in place of four; for each die it still falls from 256 GB to 96 GB. Reported as decided, not announced.')],
    src: from(M.SOURCES, 'TrendForce, Rubin Ultra', 'Micron’s 2027', 'Samsung'),
  }));
  peek(phrase(s, 'about three times the wafer area'), () => ({
    title: 'HBM takes the wafers',
    body: [meter(M.WAFERS), cap('Share of all memory wafers going into HBM at each year’s end. Every stack made is ordinary memory not made.')],
    src: from(M.SOURCES, 'TrendForce, HBM’s share'),
  }));
  peek(figure(s, 'Memory’s share'), () => ({
    title: 'Memory is most of the cost',
    body: [
      h('HBM’s share of what goes into an AI chip, by cost'),
      meter([
        ['Early 2024', 52, ''],
        ['Late 2025', 63, ''],
      ]),
      cap('Across the largest chip designers, as Epoch AI counts it.'),
    ],
    src: from(M.SOURCES, 'Epoch AI, what an AI chip costs'),
  }));
  peek(figure(s, 'A standard memory chip'), () => ({
    title: 'The price of memory',
    body: [line(M.PRICES), cap('Contract price of one DDR4 8Gb chip, month by month. It is an older kind of chip that makers are winding down, so it rose faster than memory as a whole.')],
    src: from(M.SOURCES, 'TrendForce, memory contract', 'SBS Biz'),
  }));
}

function packaging() {
  const s = rest('package');
  peek(figure(s, 'CoWoS capacity'), () => ({
    title: 'TSMC’s packaging lines',
    body: [
      cols(K.LINES.map(([year, n, , , plan]) => [year, n, `${n}k`, plan])),
      key([
        ['is-main', 'Reported'],
        ['is-plan', 'Planned'],
      ]),
      cap('Thousands of wafers a month. Press and analyst figures: TSMC publishes none.'),
    ],
    src: from(K.SOURCES, 'TrendForce, CoWoS'),
  }));
  peek(phrase(s, 'side by side on a silicon base'), () => ({
    title: 'The base keeps growing',
    body: [
      areas([
        ['3.5×', 3.5, '2025'],
        ['5.5×', 5.5, 'now'],
        ['9.5×', 9.5, '2027'],
        ['14×', 14, '2028'],
      ]),
      cap('The silicon base of one package, in multiples of the largest area one exposure can print. A bigger base carries more: about 10 big dies and 20 memory stacks by 2028.'),
    ],
    src: from(K.SOURCES, 'TSMC, 2026', 'TSMC, 9.5'),
  }));
  peek(phrase(s, 'One bad joint'), () => ({
    title: 'The joints are the next step',
    body: [
      pitches([
        ['Solder bumps', 40, 'about 40 µm apart'],
        ['Hybrid bonding', 9, '6 to 9 µm'],
        ['By 2029', 4.5, '4.5 µm'],
      ]),
      cap('Joins in the same small patch. Today chips are joined by balls of solder. Hybrid bonding presses copper straight to copper. It is in AMD’s processors and AI chips and in camera sensors, but not yet in Nvidia’s GPUs or in any AI memory.'),
    ],
    src: from(K.SOURCES, 'IEEE Spectrum, hybrid', 'Semiconductor Engineering, HBM4'),
  }));
  peek(phrase(s, 'so it warps'), () => ({ title: 'What comes next', body: [list(K.NEXT)], src: from(K.SOURCES, 'TSMC, 2026', 'Tom’s Hardware, glass', 'heise') }));
  peek(phrase(s, 'None of the difficulty is about tiny transistors'), () => ({
    title: 'Where the gains now come from',
    body: [
      rows([
        ['More in one package by 2029, on TSMC’s roadmap', '48×'],
        ['From a finer process, every three years', '15–20%'],
      ]),
      h('Where TSMC’s 2026 spending goes'),
      meter(K.SPEND),
      cap('Packaging is a main lever now, beside finer transistors. Most of the money still goes into the fabs.'),
    ],
    src: from(K.SOURCES, 'Tom’s Hardware, TSMC’s CoWoS', 'TSMC, Q4 2025'),
  }));
}

function pattern() {
  const s = rest('pattern');
  peek(phrase(s, 'repeated billions of times'), () => ({
    title: 'How many fit',
    body: [bars(N.DENSITY), h('On a chip sold as 3 nm'), rows(N.REAL), cap('Transistors in one square millimetre, by generation. The names are labels: nothing on the chip is 3 nm.')],
    src: from(N.SOURCES, 'IEEE Spectrum, what node', 'WikiChip, 3 nm', 'Angstronomics'),
  }));
  peek(phrase(s, 'a few flat shapes'), () => ({
    title: 'The shapes change too',
    body: [shapes(N.SHAPES), cap('A transistor, cut across. The more sides of the channel the gate holds, the better the switch shuts off, and the smaller it can be made.')],
    src: from(N.SOURCES, 'IEEE Spectrum, TSMC’s 2 nm'),
  }));
  peek(phrase(s, 'Each layer is printed from its own drawing'), () => ({
    title: 'Each finer step costs more',
    body: [bars(N.PRICE), cap('Reported price of one wafer. A 2 nm wafer costs about half as much again as a 3 nm one, and fits about 15% more.')],
    src: from(N.SOURCES, 'Tom’s Hardware, reported wafer', 'SemiAnalysis, the cost'),
  }));
}

export function initPeeks() {
  scanner();
  memory();
  packaging();
  pattern();
}
