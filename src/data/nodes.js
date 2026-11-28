// ---------------------------------------------------------------------------------
// Figures for the notes in the margin of step 10 (ui/peeks.js). Gathered 28 November 2026. Densities and pitches are other people's
// measurements and estimates of TSMC's processes (WikiChip, Angstronomics,
// TechInsights); the gains are TSMC's own claims; wafer prices are press reports
// and analyst estimates, since TSMC publishes none.
// ---------------------------------------------------------------------------------

/** The three shapes a transistor has had: [name, when, what the gate touches]. */
export const SHAPES = [
  ['Flat', 'until about 2011', 'The gate lies on top: one side'],
  ['Fin', '2011 to 2025', 'The gate wraps a fin: three sides'],
  ['Ribbons', '2022 at Samsung, 2025 at TSMC', 'The gate surrounds each ribbon: all four'],
];

/** What is really on a chip sold as "3 nm" (TSMC's N3E, as measured by WikiChip). */
export const REAL = [
  ['Between the closest two wires', '23 nm'],
  ['From one fin to the next', '26 nm'],
  ['From one gate to the next', '48 nm'],
];

/** Logic transistors per square millimetre, in millions, in the densest cells: [name, value, what, label, 'plan'?]. */
export const DENSITY = [
  ['7 nm', 91, '2018', '91 million'],
  ['5 nm', 138, '2020: this GPU’s family', '138 million'],
  ['3 nm', 216, '2023', '216 million'],
  ['2 nm', 313, 'late 2025, an estimate', '313 million', 'plan'],
];

/** How much denser each step is than the last, by TSMC's own claims. The last two count whole chips, not logic alone. */
export const STEP = [
  ['16 → 7 nm', 3, '', '3×'],
  ['7 → 5 nm', 1.8, '', '1.8×'],
  ['5 → 3 nm', 1.6, '', '1.6×'],
  ['3 → 2 nm', 1.15, 'whole chip', 'over 1.15×'],
  ['2 nm → A16', 1.1, 'whole chip', '1.07 to 1.1×'],
];

/** Reported price of one wafer, in thousands of US dollars. */
export const PRICE = [
  ['7 nm', 10, '2018', '$10,000'],
  ['5 nm', 16, '2020', '$16,000'],
  ['3 nm', 19, '2022', '$18,000–20,000'],
  ['2 nm', 30, '2025', 'about $30,000'],
  ['A16', 45, 'rumoured, for 2027', '$45,000', 'plan'],
];

/** Layers printed with EUV, as reported. */
export const EUV = [
  ['7 nm, second version', 4, '', '4'],
  ['5 nm', 14, '', '14'],
  ['3 nm', 25, 'first version; the cheaper one uses 19', '25'],
];

export const NVIDIA = [
  ['B300, the GPU on this page', '4NP, of the 5 nm family'],
  ['Rubin, 2026', '3 nm'],
  ['Feynman, 2028, as reported', 'A16'],
];

export const SOURCES = [
  ['TSMC, its process pages', 'https://www.tsmc.com/english/dedicatedFoundry/technology/logic/l_2nm'],
  ['TSMC, high-performance platform', 'https://www.tsmc.com/english/dedicatedFoundry/technology/platform_HPC_tech_advancedTech'],
  ['TSMC, Q1 2025 call', 'https://investor.tsmc.com/english/encrypt/files/encrypt_file/reports/2025-04/7630274eecc1197a4e3ea6a415f44a47204fe10a/TSMC%201Q25%20Transcript.pdf'],
  ['IEEE Spectrum, what node names mean', 'https://spectrum.ieee.org/a-better-way-to-measure-progress-in-semiconductors'],
  ['IEEE Spectrum, TSMC’s 2 nm', 'https://spectrum.ieee.org/tsmc-n2'],
  ['IEEE Spectrum, power from the back', 'https://spectrum.ieee.org/backside-power-delivery-2661088734'],
  ['WikiChip, 3 nm', 'https://fuse.wikichip.org/news/7375/tsmc-n3-and-challenges-ahead/'],
  ['WikiChip, 7 nm', 'https://fuse.wikichip.org/news/2408/tsmc-7nm-hd-and-hp-cells-2nd-gen-7nm-and-the-snapdragon-855-dtco/'],
  ['Angstronomics, 5 nm measured', 'https://www.angstronomics.com/p/the-truth-of-tsmc-5nm'],
  ['Tom’s Hardware, 2 nm density estimate', 'https://www.tomshardware.com/tech-industry/intels-18a-and-tsmcs-n2-process-nodes-compared-intel-is-faster-but-tsmc-is-denser'],
  ['Tom’s Hardware, A16 slips to 2027', 'https://www.tomshardware.com/tech-industry/semiconductors/tsmc-unveils-process-technology-roadmap-through-2029-a12-a13-n2u-announced-a16-slips-to-2027'],
  ['Tom’s Hardware, reported wafer prices', 'https://www.tomshardware.com/tech-industry/semiconductors/tsmc-could-charge-up-to-usd45-000-for-1-6nm-wafers-rumors-allege-a-50-percent-increase-in-pricing-over-prior-gen-wafers'],
  ['SemiAnalysis, the cost of 3 nm', 'https://newsletter.semianalysis.com/p/tsmcs-3nm-conundrum-does-it-even'],
  ['EE Times, the cost per transistor', 'https://www.eetimes.com/tsmc-price-hikes-end-the-era-of-cheap-transistors/'],
  ['Nvidia, Blackwell', 'https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/'],
  ['SemiAnalysis, Feynman', 'https://newsletter.semianalysis.com/p/nvidia-the-inference-kingdom-expands'],
];
