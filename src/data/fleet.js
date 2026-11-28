// ---------------------------------------------------------------------------------
// Figures for the notes in the margin of step 07 (ui/peeks.js).
// Gathered 27 November 2026. Each block says where its numbers come from; SOURCES
// at the bottom holds the links. Anything marked "unchecked" was not re-read then.
// ---------------------------------------------------------------------------------

/** EUV machines in ASML's sales, by the year the sale was booked (which can trail delivery). */
export const SOLD = [
  [2016, 4], // ASML 20-F for 2017
  [2017, 11], // ASML 20-F for 2017
  [2018, 18], // AnandTech
  [2019, 26], // ASML, quoted by AnandTech
  [2020, 31], // Asia Business Daily
  [2021, 42], // Asia Business Daily
  [2022, 40], // unchecked: ASML 2022 annual report, from memory. Fits its EUV sales (€7.0bn, since 2023 was "up 30% to €9.1bn").
  [2023, 53], // ASML Q4 2023 release (it shipped 42 that year; the rest were 2022 deliveries accepted late)
  [2024, 44], // ASML Q4 2024 investor presentation
  [2025, 48], // includes High-NA. Tom's Hardware; the unit count is not in ASML's own release as found
];

/** The least ASML has said it will ship: standard (low-NA) machines only. */
export const PLANNED = [
  [2026, 60], // ASML Q1 2026 release, via Seoul Economic Daily
  [2027, 80], // same article: "a minimum of 80 units"
];

export const QUEUE = [
  ['High-NA machines shipped by the end of 2025', '8'],
  ['Orders waiting at the end of 2025', '€38.8 billion'],
  ['Standard machines are sold out', 'through 2027'],
];

/**
 * How many layers of one chip are printed with EUV: [chip, layers, what it is, label].
 * Reported counts, which differ by a few between sources (5 nm: 10 to 15; 3 nm: 20 to 25).
 */
export const LAYERS = [
  ['28 nm and older', 0, 'most of the world’s chips'],
  ['7 nm', 4, 'the first to use it, in 2019'], // unchecked: TSMC's N7+, from memory
  ['5 nm', 14, 'the logic in this GPU'],
  ['3 nm', 25, 'the newest phone and AI chips'],
  ['Newest memory', 7, 'DRAM, like the stacks beside the GPU', '5–7'], // Samsung up to 7, SK hynix 5 (TheElec, via TrendForce)
];

/** TSMC is the only owner that publishes a share. The order of the rest is TrendForce's, for late 2024. */
export const SHARE = { tsmc: 56, year: 2023, was: 42, wasYear: 2019 };
export const OWNERS = [
  ['TSMC', 'Taiwan', '56% of all installed, by its own count for 2023. About 130 machines in mid-2024, by one outside estimate.'],
  ['Samsung', 'South Korea', 'No count published. Uses them for both logic and memory.'],
  ['Intel', 'United States', 'No count published. First to run High-NA machines.'],
  ['SK hynix', 'South Korea', 'About 20 in late 2025, and reported to be adding 20 more by 2027.'],
  ['Micron', 'United States', 'No count published. The last of the five to adopt EUV.'],
  ['China', null, 'None. The Dutch government has never licensed an EUV export there.'], // unchecked this session: long reported
];

export const TSMC = [
  ['Its EUV machines, 2019 to 2023', '10 times as many'],
  ['Wafers it prints with EUV', '30 times as many'],
  ['Wafers per machine per day', 'doubled'],
  ['Spent on plants and equipment, 2025', '$40.9 billion'],
  ['Planned for 2026', '$52–56 billion'],
];

/** Wafers an hour. Standard machines at a 30 mJ/cm² dose; High-NA at ASML's own rating. */
export const MODELS = [
  {
    group: 'Standard',
    what: 'prints lines 13 nm wide',
    rows: [
      ['NXE:3400C', '2019', 135],
      ['NXE:3600D', '2021', 160],
      ['NXE:3800E', '2024', 220],
      ['NXE:3800F', 'about 2027', 260, 'plan'],
    ],
  },
  {
    group: 'High-NA',
    what: 'prints lines 8 nm wide',
    rows: [
      ['EXE:5000', '2023', 110],
      ['EXE:5200B', '2025', 175],
    ],
  },
];

/** What is reported to be short in 2026. The packaging and wafer rows are trade analysts' figures, not company filings. */
export const SHORT = [
  ['Memory', 'short through 2027'],
  ['TSMC’s 3 nm wafers', 'more than fully booked'],
  ['Packaging the chips', 'tight but easing'],
  ['EUV machines', 'sold out through 2027'],
];

export const ASML = [
  ['Sales', '€32.7 billion'],
  ['From new EUV machines', '€11.6 billion'],
  ['Average per EUV machine', 'about €240 million'], // 11.6bn over 48
  ['From servicing and upgrading', '€8.2 billion'],
  ['Profit', '€9.6 billion'],
  ['Its forecast for 2026 sales', '€44–45 billion'],
];

/** Gross margin: what is left of 100 of sales after the cost of making the product. */
export const MARGIN = [
  ['ASML', 52.8, '2025'],
  ['ASML', 56, '2026, its forecast', 'plan'],
  ['TSMC', 59.9, '2025'],
];

export const SOURCES = [
  ['ASML, 2025 results', 'https://www.asml.com/en/news/press-releases/2026/q4-2025-financial-results'],
  ['ASML, Q3 2026 results', 'https://www.sec.gov/Archives/edgar/data/0000937966/000162828026065813/pressreleasefinancialresul.htm'],
  ['ASML, 2017 annual report', 'https://www.sec.gov/Archives/edgar/data/0000937966/000093796618000007/a2017integratedreportbased.htm'],
  ['ASML, Q4 2023 results', 'https://investor.asml.com/static-files/4c406bf0-dcb6-4d60-ae04-55889e9f456b'],
  ['ASML, EUV systems', 'https://www.asml.com/en/products/euv-lithography-systems'],
  ['AnandTech, 2018 and 2019', 'https://www.anandtech.com/show/15428'],
  ['Asia Business Daily, 2020 and 2021', 'https://www.asiae.co.kr/en/article/2022011916291095334'],
  ['Tom’s Hardware, 2024 and 2025', 'https://www.tomshardware.com/tech-industry/semiconductors/asml-projects-usd71-billion-in-revenue-by-2030-as-demand-for-euv-lithography-machines-intensifies-due-to-ai-boom-china-sales-lag-behind-while-company-cashes-in-on-high-end-twinscan-systems'],
  ['Tom’s Hardware, the roadmap', 'https://www.tomshardware.com/tech-industry/semiconductors/asml-lithograpy-roadmap-examined-from-duv-to-hyper-na'],
  ['Tom’s Hardware, TSMC’s machines', 'https://www.tomshardware.com/tech-industry/semiconductors/how-tsmc-managed-to-increase-efficiency-of-asmls-euv-tools-system-level-optimizations-and-in-house-pellicles-chipmaker-boosted-euv-driven-wafer-production-by-30x-over-six-years-while-reducing-power-consumption-by-24-percent'],
  ['AnandTech, TSMC’s share', 'https://www.anandtech.com/show/21402/tsmc-shares-euv-progress-more-tools-more-wafers-best-pellicles-less-power'],
  ['Seoul Economic Daily, 2026 deliveries', 'https://en.sedaily.com/business/2026/04/16/two-thirds-of-euv-goes-to-korea-samsung-sk-sweep-up-ai-chip'],
  ['TrendForce, SK hynix', 'https://www.trendforce.com/news/2025/09/25/news-sk-hynix-reportedly-doubling-euv-fleet-by-2027-potentially-set-to-rank-third-globally/'],
  ['Reuters, sold out through 2027', 'https://www.thestar.com.my/tech/tech-news/2026/09/14/analysis-asml-extends-chipmaking-dominance-as-customers-embrace-high-na'],
  ['Focus Taiwan, TSMC in 2025', 'https://focustaiwan.tw/business/202601150020'],
  ['Fusion Worldwide, what is short in 2026', 'https://www.fusionww.com/insights/inside-the-ai-bottleneck-cowos-hbm-and-2-3nm-capacity-constraints-through-2027'],
  ['Tom’s Hardware, EUV layers at 5 and 3 nm', 'https://www.tomshardware.com/news/asml-and-tsmc-reveal-more-details-about-3nm-process-technology'],
  ['TrendForce, EUV layers in DRAM', 'https://www.trendforce.com/news/2024/07/22/news-samsungs-2nm-node-will-reportedly-feature-30-more-euv-layers/'],
  ['OECD, which nodes need EUV', 'https://www.oecd.org/en/publications/the-chip-landscape_02dbd028-en/full-report/component-6.html'],
  ['TechInsights, SMIC at 7 nm', 'https://www.techinsights.com/blog/chinas-smic-plays-7-nm-card'],
];
