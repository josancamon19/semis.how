// ---------------------------------------------------------------------------------
// Figures for the notes in the margin of step 15 (ui/peeks.js).
// Gathered 28 November 2026 by a research pass that was asked to check the claim
// "everyone is focusing on packaging as the clearest step of improvement", including
// the evidence against it. Its verdict: packaging is a main lever, alongside shrinking
// transistors; hybrid bonding is the next step, not yet the one today's GPUs use.
// Quotes were read through a page reader: check wording before publishing any.
// ---------------------------------------------------------------------------------

/** The silicon base of one package, in multiples of the largest area one exposure can print. */
export const BASE = [
  ['3.5×', 3.5, 'in 2025'],
  ['5.5×', 5.5, 'in production now: up to 12 memory stacks'],
  ['9.5×', 9.5, 'planned for 2027'],
  ['14×', 14, 'planned for 2028: about 10 big dies and 20 memory stacks'],
];

/** TSMC's packaging lines, in wafers a month. Press and analyst figures: TSMC publishes no counts. */
export const LINES = [
  ['2024', 38, '35,000 to 40,000', '38,000'],
  ['2025', 78, 'forecasts of 75,000 to 80,000', '78,000'],
  ['2026', 130, '120,000 to 140,000', '130,000'],
  ['2027', 200, 'the target', '200,000', 'plan'],
  ['2028', 260, 'reported plan', '260,000', 'plan'],
];

/** How closely two chips can be joined: spacing between connections, in micrometres. */
export const PITCH = [
  ['Solder bumps', 40, 'about 40 µm apart: how GPUs and their memory are joined today'],
  ['Hybrid bonding', 9, '6 to 9 µm: in production for stacked processors and camera sensors'],
  ['By 2029', 4.5, '4.5 µm: TSMC’s stated path'],
];

export const NEXT = [
  ['Bigger', '2027 to 2029', 'The silicon base grows to 9.5 and then 14 exposures across, to carry more dies and more memory.'],
  ['Panels', '2028 to 2029', 'Square panels in place of round wafers, so less of each one is wasted. TSMC’s pilot line was due in mid-2026.'],
  ['Glass', 'around 2030', 'Glass in place of the plastic board under the chip: flatter, and it warps less as packages grow.'],
  ['Light', 'from 2025', 'Optical links built into the package, so data leaves as light instead of through copper. Nvidia’s network switches have them already.'],
  ['Stacks', '2028 to 2029', 'Processor on processor. AMD does it already; Nvidia plans it for the generation after next. The open problem is cooling the chip underneath.'],
];

/** Where TSMC's 2026 spending goes, by its own split on the January 2026 call. */
export const SPEND = [
  ['Finer processes', 75, 'the fabs themselves', null, '70–80%'],
  ['Packaging and the rest', 15, 'with testing and mask making', null, '10–20%'],
  ['Specialty chips', 10, '', null, 'about 10%'],
];

export const MONEY = [
  ['Advanced packaging, share of TSMC’s sales', '8% → 10% → low teens'],
  ['ASE, the largest packager, 2026 spending', '$11.5 billion'],
  ['SK hynix’s new packaging plant in Korea', '$12.9 billion'],
];

export const SOURCES = [
  ['TSMC, 2026 technology roadmap', 'https://pr.tsmc.com/english/news/3302'],
  ['TSMC, 9.5-reticle CoWoS', 'https://pr.tsmc.com/english/news/3228'],
  ['Tom’s Hardware, TSMC’s CoWoS roadmap', 'https://www.tomshardware.com/tech-industry/semiconductors/tsmcs-details-next-gen-cowos-roadmap-over-14-reticle-packages-and-48x-leap-in-compute-power-expected-by-2029-massive-size-enables-24-hbm5e-stacks-and-additional-memory-bandwidth-jump'],
  ['TSMC, Q4 2025 call', 'https://investor.tsmc.com/japanese/encrypt/files/encrypt_file/reports/2026-01/51d09df96cd89ac19d65af39032b038dc2896a24/TSMC%204Q25%20Transcript.pdf'],
  ['TSMC, Q2 2026 call', 'https://www.fool.com/earnings/call-transcripts/2026/07/16/tsm-tsm-q2-2026-earnings-call-transcript/'],
  ['SemiAnalysis, packaging as the scaling vector', 'https://newsletter.semianalysis.com/p/ectc2026'],
  ['SemiAnalysis, what changed in Rubin', 'https://newsletter.semianalysis.com/p/vera-rubin-extreme-co-design-an-evolution'],
  ['Epoch AI, what held chip output back in 2025', 'https://epoch.ai/data-insights/ai-chip-supply-chain-constraints'],
  ['IEEE Spectrum, hybrid bonding', 'https://spectrum.ieee.org/hybrid-bonding'],
  ['IEEE Spectrum, bonding pitches', 'https://spectrum.ieee.org/hybrid-bonding-2677022836'],
  ['Tom’s Hardware, hybrid bonding roadmap', 'https://www.tomshardware.com/tech-industry/semiconductors/hybrid-bonding-roadmap-examined'],
  ['Semiconductor Engineering, HBM4 keeps solder', 'https://semiengineering.com/hbm4-sticks-with-microbumps-postponing-hybrid-bonding/'],
  ['Semiconductor Engineering, scaling beyond the transistor', 'https://semiengineering.com/chip-scaling-moves-beyond-the-transistor/'],
  ['TrendForce, CoWoS capacity in 2026', 'https://www.trendforce.com/news/2026/06/15/news-tsmc-cowos-supply-demand-gap-reportedly-seen-narrowing-from-20-to-10-by-end-2026-as-capacity-expands'],
  ['TrendForce, CoWoS to double by 2028', 'https://trendforce.com/news/2026/09/14/news-tsmc-reportedly-targets-22-2nm-16-3nm-capacity-boost-by-mid-2027-cowos-to-double-by-2028'],
  ['TrendForce, panel packaging', 'https://www.trendforce.com/news/2026/04/13/news-tsmc-advances-panel-level-packaging-copos-pilot-line-reportedly-set-for-june-completion-2028-29-ramp-eyed/'],
  ['Tom’s Hardware, glass substrates', 'https://www.tomshardware.com/tech-industry/manufacturing/glass-substrate-roadmap-examined'],
  ['Nvidia, co-packaged optics', 'https://developer.nvidia.com/blog/scaling-ai-factories-with-co-packaged-optics-for-better-power-efficiency/'],
  ['heise, stacked logic in 2028', 'https://heise.de/-11214678'],
  ['TrendForce, Rubin Ultra stays at two dies', 'https://www.trendforce.com/news/2026/04/01/news-nvidias-rubin-ultra-seen-sticking-to-dual-die-design-on-packaging-constraints-tsmc-3nm-demand-intact/'],
  ['Focus Taiwan, ASE’s spending', 'https://focustaiwan.tw/business/202610300006'],
  ['Korea Times, SK hynix’s packaging plant', 'https://www.koreatimes.co.kr/business/tech-science/20260113/sk-hynix-confirms-13-bil-packaging-fab-construction-in-cheongju'],
];
