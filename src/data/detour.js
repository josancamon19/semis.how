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
    // What the card says as the stop is scrolled through: [from how far in, heading, text].
    // Each one says what is happening and what it means for writing tokens.
    phases: [
      [0, 'A wafer of GPU dies', 'Sixty-four copies of one design, each as large as one exposure can print. Scroll to cut it up.'],
      [0.12, 'Sawn apart', 'Every die is tested, and the good ones are lifted off the wafer.'],
      [0.45, 'Two dies make one GPU', 'Set side by side on a base they can compute, but they hold almost no memory of their own.'],
      [0.68, 'The memory goes beside them', 'Eight stacks, 288 GB, bought from a memory maker. This is where the model lives while it runs.'],
      [0.9, 'Every token crosses the gap', 'To write one token the chip reads the whole model out of those stacks. That trip, made again for every token, sets its speed. Its strength is room: the largest models fit, and it answers many people at once.'],
    ],
    specs: [
      ['The chip', 'Two dies, each about as large as one exposure can print'],
      ['Its memory', '288 GB, in 8 stacks beside them'],
      ['It gains', 'Runs any model and holds the most memory. 230 tokens a second, for one user'],
      ['It gives up', 'Every number has to cross from the stacks to the die, and the stacks are in short supply'],
    ],
    // who builds this way, and what each calls its chip: [company, product]
    makers: [
      ['nvidia', 'GPUs'],
      ['amd', 'GPUs'],
      ['alphabet', 'TPU'],
      ['amazon', 'Trainium'],
      ['microsoft', 'Maia'],
      ['meta', 'MTIA'],
    ],
    makersLabel: 'Who builds this way, and what they call theirs',
    race: 0,
    speed: '230 tokens a second',
    hint: 'Click a die to flaw it.',
    secs: 8,
  },
  {
    tab: 'Keep it whole',
    who: 'Cerebras',
    title: 'Do not cut it at all',
    phases: [
      [0, 'Start again from the wafer', 'The package comes apart. This time the memory will not sit in stacks.'],
      [0.2, 'Print a different pattern', 'The same wafer and the same machines, another design: 84 blocks of small cores, each with its memory beside it.'],
      [0.44, 'Trim it, do not cut it', 'Only the rounded edges come off. The saw never goes between the blocks.'],
      [0.58, 'Wire across the saw lines', 'Each block is joined to its neighbours, so the whole square works as one chip.'],
      [0.78, 'Memory within reach of every core', 'No number has to leave the silicon to be read, so tokens come many times faster. The price is room: 44 GB is all there is, so a large model is split over several wafers.'],
      [0.9, 'Flaws are routed around', 'Every wafer has some. Spare cores are built in, and the wiring skips the dead ones.'],
    ],
    specs: [
      ['The chip', 'The whole wafer: 46,225 mm², 4 trillion transistors'],
      ['Its memory', '44 GB, spread among the cores'],
      ['It gains', 'Nothing has to leave the silicon. From 8 to 40 times a GPU’s speed'],
      ['It gives up', 'Its 44 GB is little more than one of a GPU’s eight stacks, so a large model is split across wafers, each needing power and cooling built for it'],
    ],
    makers: [['cerebras', 'Wafer-Scale Engine']],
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
    phases: [
      [0, 'Clear the wafer', 'The blocks come off and the memory lifts away.'],
      [0.12, 'A board of separate chips', 'This design goes back to cutting the wafer up, but gives each chip a small job.'],
      [0.32, 'Many chips, one model', 'Each chip holds one part of the model. 256 of them fill a rack.'],
      [0.56, 'The memory goes inside', 'About 500 MB in each chip, of the fastest kind there is, set right in among the logic. Nothing is fetched from beside the chip, because nothing is beside it.'],
      [0.86, 'Tokens pass down the line', 'Each chip does its part and hands on, to a timetable fixed in advance. That is quick and steady for one person. The price is the count: one model takes a great many chips.'],
    ],
    specs: [
      ['The chip', 'Near the largest one exposure can print, made by Samsung at 4 nm'],
      ['Its memory', 'About 500 MB inside each chip, and none beside it'],
      ['It gains', 'Needs no memory stacks. Nearly 3 times a GPU’s speed'],
      ['It gives up', 'One model takes a great many chips'],
    ],
    makers: [
      ['groq', 'LPU'],
      ['nvidia', 'Groq 3 LPU'],
    ],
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
    phases: [
      [0, 'Draw the chips together', 'One more step the same way: no separate memory at all.'],
      [0.28, 'One model’s numbers', 'A model is a long list of numbers. Every other chip keeps that list in memory and reads it for each token.'],
      [0.45, 'Print them into the chip', 'Here the numbers are part of the pattern itself, fixed on the day the chip is made.'],
      [0.95, 'Nothing left to read', 'With no list to fetch, it writes about seventy times faster than a GPU. The price is the model: this chip runs that one, for life.'],
    ],
    specs: [
      ['The chip', '815 mm², made by TSMC at 6 nm'],
      ['Its memory', 'None to load: the model is the pattern'],
      ['It gains', 'About 70 times a GPU’s speed, on its one model'],
      ['It gives up', 'One chip, one model, for life'],
    ],
    makers: [['etched']],
    makersPlain: [['Taalas', 'HC1']],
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
