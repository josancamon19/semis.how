// ---------------------------------------------------------------------------------
// Figures for the notes in the margin of step 13 (ui/peeks.js). Gathered 28 November 2026. Much of it is press reporting of supply-chain
// sources; Nvidia has confirmed none of the Rubin Ultra changes.
// ---------------------------------------------------------------------------------

/** High-bandwidth memory on one GPU, in gigabytes: [name, GB, what, label, 'plan'?]. */
export const PER_GPU = [
  ['B300', 288, 'today’s GPU, the one on this page', '288 GB'],
  ['Rubin', 288, 'its successor, 2026', '288 GB'], // unchecked: Nvidia's stated figure, from memory
  ['Rubin Ultra, as shown', 1024, 'the plan for 2027, with four dies', '1 TB', 'plan'],
  ['Rubin Ultra, as now planned', 192, 'with two dies, as reported', '192 GB', 'plan'],
];

/**
 * The long-running benchmark for ordinary computer memory: the average fixed transaction
 * (contract) price of one DDR4 8Gb chip, in US dollars, as DRAMeXchange (TrendForce)
 * publishes it at each month's end. Gathered from the Korean and Taiwanese press reports
 * of each month; every reported percentage matches the ratio of the two prices.
 * September 2026 is from TrendForce's own table. November 2026 was not out yet.
 */
export const PRICES = [
  ['2025-05', 2.1],
  ['2025-06', 2.6],
  ['2025-07', 3.9],
  ['2025-08', 5.7],
  ['2025-09', 6.3],
  ['2025-10', 7.0],
  ['2025-11', 8.1],
  ['2025-12', 9.3],
  ['2026-01', 11.5],
  ['2026-02', 13.0],
  ['2026-03', 13.0],
  ['2026-04', 16.0],
  ['2026-05', 20.0],
  ['2026-06', 21.0],
  ['2026-07', 24.0],
  ['2026-08', 25.0],
  ['2026-09', 26.0],
  ['2026-10', 27.5],
];

export const SHORT = [
  ['Companies that make HBM', '3'],
  ['Their HBM for 2026', 'sold out'],
  ['Their HBM for 2027', 'all but sold out'],
  ['What Micron can fill of its orders', 'half to two-thirds'],
  ['HBM’s share of what goes into an AI chip, by cost', '52% → 63%'], // Epoch AI: Q1 2024 to Q4 2025
];

/** Share of all DRAM wafers that go into HBM at each year's end (TrendForce, June 2026). */
export const WAFERS = [
  ['2025', 18, 'of memory wafers went to HBM'],
  ['2026', 22, 'by the year’s end'],
  ['2027', 30, 'forecast', 'plan'],
];

/**
 * Growth over the year before, as a multiple, by calendar year: [year, multiple, 'plan'?].
 * Three different measures of physical volume, so that 2026's price rises do not distort them.
 *  - compute: AI computing power sold, in H100-equivalents: sums of Epoch AI's quarterly
 *    estimates (2024, 2025) and its own year-on-year figure for the second quarter of 2026.
 *  - hbm: high-bandwidth memory, in bits: TrendForce forecasts, some for supply and some for
 *    demand, several stated as "over". 2027 is its 50 to 60%.
 *  - dram: all DRAM, in bits: Micron's statements on its earnings calls.
 */
export const GROWTH = {
  compute: [['2024', 3.9], ['2025', 2.7], ['2026', 2.2], ['2027', null]],
  hbm: [['2024', 3.6], ['2025', 2.3], ['2026', 1.7], ['2027', 1.55, 'plan']],
  dram: [['2024', 1.18], ['2025', 1.22], ['2026', 1.25], ['2027', 1.22, 'plan']],
};

/** Memory's share of what a Rubin Ultra rack costs to build (SemiAnalysis, as reported). */
export const COST = [
  ['As planned', 41, 'with 1 TB per GPU'],
  ['Halved', 28, 'with half the memory', 'plan'],
];

export const SOURCES = [
  ['Epoch AI, computing capacity added each quarter', 'https://epoch.ai/data-insights/ai-computing-capacity-additions-doubling'],
  ['Epoch AI, chip sales data', 'https://epoch.ai/data/ai_chip_sales_timelines_by_chip.csv'],
  ['Epoch AI, memory as the limit', 'https://epoch.ai/latest/introducing-the-ai-chip-components-explorer'],
  ['Epoch AI, what an AI chip costs', 'https://epoch.ai/data-insights/ai-chip-component-cost-shares'],
  ['TrendForce, HBM in 2024', 'https://trendforce.com/presscenter/news/20240318-12081.html'],
  ['TrendForce, HBM in 2025 and 2026', 'https://www.trendforce.com/presscenter/news/20251030-12762.html'],
  ['TrendForce, HBM in 2027', 'https://trendforce.com/presscenter/news/20260804-13166.html'],
  ['TrendForce, HBM’s share of wafers', 'https://www.trendforce.com/presscenter/news/20260602-13074.html'],
  ['Micron, September 2026 remarks', 'https://s25.q4cdn.com/621799436/files/doc_financials/2026/q4/Q4-FY26-Prepared-Remarks.pdf'],
  ['Micron, December 2025 call', 'https://www.fool.com/earnings/call-transcripts/2025/12/17/micron-mu-q1-2026-earnings-call-transcript/'],
  ['TrendForce, memory contract prices', 'https://www.trendforce.com/price/dram/dram_contract'],
  ['Asia Business Daily, May 2025 price', 'https://view.asiae.co.kr/en/article/2025053010430229018'],
  ['Financial News, April 2026 price', 'https://en.fnnews.com/news/202604302242189756'],
  ['Korea JoongAng Daily, July 2026 price', 'https://www.koreajoongangdaily.com/business/ai-demand-pushes-dram-nand-flash-prices-to-record-highs/12805624'],
  ['SBS Biz, October 2026 price', 'https://biz.sbs.co.kr/amp/article/20000343389'],
  ['TrendForce, Rubin Ultra moves to 8-high HBM4', 'https://www.trendforce.com/news/2026/10/27/news-nvidias-memory-shake-up-rubin-ultra-rethinks-12-hi-hbm4e-for-8-hi-hbm4-rubin-gpu-bandwidth-cut-13/'],
  ['Seoul Economic Daily, the first report', 'https://en.sedaily.com/international/2026/08/07/nvidia-weighs-cutting-hbm-capacity-for-rubin-ultra'],
  ['Yahoo Finance, the cut and BofA’s reading', 'https://finance.yahoo.com/technology/ai/articles/nvidia-cutting-rubin-ultra-memory-144037304.html'],
  ['SemiAnalysis figures, as reported', 'https://aistockwire.com/blog/nvidia-rubin-ultra-hbm-cut-memory-40-percent-rack-cost-semianalysis'],
  ['Samsung, 2027 HBM sold out, as reported', 'https://shattered.io/samsung-sells-out-2027-hbm-as-hbm4-sales-triple-supply-crunch-2026/'],
  ['Micron’s 2027 supply, as reported', 'https://frontierdecoded.com/story/agent-micron-locks-2027-hbm-supply-at-higher-price-20261003'],
  ['TrendForce wafer share, as reported', 'https://shattered.io/hbm-memory-shortage-23-percent-dram-wafers-nears-30-percent-2027-trendforce/'],
  ['SK hynix on 2027, as reported', 'https://neuralwired.com/2026/08/18/sk-hynix-hbm-memory-shortage-2027/'],
];
