// ---------------------------------------------------------------------------------
// Words and figures for the side path off step 10: other
// things that can be done with a printed wafer. Gathered 28 November 2026.
// Speeds are for one user asking one question of the same small model, Llama 3.1 8B.
// ---------------------------------------------------------------------------------

export const STOPS = [
  {
    tab: 'Cut it up',
    who: 'Nvidia, and nearly everyone',
    title: 'Cut the wafer into dies',
    body: 'The usual way, and the one this page follows. The wafer is sawn into dies, and good ones are packaged, two to a GPU, beside stacks of memory bought from someone else.',
    specs: [
      ['The chip', 'Two dies, each about as large as one exposure can print'],
      ['Its memory', '288 GB, in 8 stacks beside them'],
      ['It gains', 'Runs any model, and holds the most memory'],
      ['Its speed', '230 tokens a second, for one user'],
      ['It gives up', 'Every number has to cross from the stacks to the die, and the stacks are in short supply'],
    ],
    makers: ['nvidia', 'amd', 'alphabet', 'amazon', 'microsoft', 'meta'],
    makersLabel: 'Who builds this way',
    race: 0,
    speed: '230 tokens a second',
    hint: 'Click a die to flaw it.',
    secs: 8,
  },
  {
    tab: 'Keep it whole',
    who: 'Cerebras',
    title: 'Do not cut it at all',
    body: 'Keep the largest square that fits on the wafer and sell it as one chip: 84 printed blocks, wired to each other across the lines where the saw would have gone. It prints 970,000 cores and switches on the best 900,000.',
    specs: [
      ['The chip', 'The whole wafer: 46,225 mm², 4 trillion transistors'],
      ['Its memory', '44 GB, spread among the cores'],
      ['It gains', 'Nothing has to leave the silicon. From 8 to 40 times a GPU’s speed'],
      ['It gives up', 'Its 44 GB is little more than one of a GPU’s eight stacks, so a large model is split across wafers, each needing power and cooling built for it'],
    ],
    makers: ['cerebras'],
    makersLabel: 'Who builds this way: one company',
    race: 2,
    speed: 'From 8 to 40 times a GPU’s speed',
    hint: 'Click the wafer to flaw it.',
    secs: 12,
  },
  {
    tab: 'Memory inside',
    who: 'Groq',
    title: 'Put the memory inside the chip',
    body: 'No stacks beside it. Each chip carries a little of the fastest kind of memory inside, and one model is spread across many chips, 256 to a rack, that pass the work down the line on a fixed beat.',
    specs: [
      ['The chip', 'Near the largest one exposure can print, made by Samsung at 4 nm'],
      ['Its memory', 'About 500 MB inside each chip, and none beside it'],
      ['It gains', 'Needs no memory stacks. Nearly 3 times a GPU’s speed'],
      ['It gives up', 'One model takes a great many chips'],
    ],
    makers: ['groq', 'nvidia'],
    makersLabel: 'Who builds this way: Groq designed it, Nvidia now sells it',
    race: 1,
    speed: 'Nearly 3 times a GPU’s speed',
    hint: 'Click the board to send an answer down the line.',
    secs: 10,
  },
  {
    tab: 'Model built in',
    who: 'Taalas',
    title: 'Print the model into the chip',
    body: 'Every other chip loads a model into memory, and can load a different one tomorrow. Here one model’s numbers are printed into the chip’s own pattern, so there is nothing to fetch.',
    specs: [
      ['The chip', '815 mm², made by TSMC at 6 nm'],
      ['Its memory', 'None to load: the model is the pattern'],
      ['It gains', 'About 70 times a GPU’s speed, on its one model'],
      ['It gives up', 'One chip, one model, for life'],
    ],
    makers: ['etched'],
    makersPlain: ['Taalas'],
    makersLabel: 'Who builds this way. Etched fixes the kind of model, not one model.',
    race: 3,
    speed: 'About 70 times a GPU’s speed',
    hint: 'Click the chip to try loading another model.',
    secs: 10,
  },
];

/** [name, what it is, tokens a second for one user]. Time for 1,000 tokens follows from it. */
export const RACE = [
  ['Nvidia H200', 'a GPU with memory stacks', 230], // Nvidia's own figure, as cited by heise
  ['Groq', 'memory inside the chip', 609], // Artificial Analysis, as cited by heise
  ['Cerebras', 'the whole wafer', 1936], // Artificial Analysis, as cited by heise
  ['Taalas HC1', 'the model printed in', 17000], // Taalas's claim; 15,000 to 16,000 in its public demo
];

export const SOURCES = [
  ['Cerebras', 'https://www.cerebras.ai/chip'],
  ['IEEE Spectrum', 'https://spectrum.ieee.org/amp/cerebras-chip-cs3-2667497526'],
  ['Tom’s Hardware', 'https://www.tomshardware.com/tech-industry/semiconductors/nvidias-20-billion-groq-deal-produces-its-first-chip'],
  ['heise', 'https://heise.de/-11185112'],
  ['CNX Software', 'https://www.cnx-software.com/2026/02/22/taalas-hc1-hardwired-llama-3-1-8b-ai-accelerator-delivers-up-to-17000-tokens-s/'],
];
