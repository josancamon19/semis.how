// What each thing you can point at is. Figures are from the source notes, or from
// Nvidia's Blackwell Ultra floorplan figure where the source is given as Nvidia.

export const PART_ORDER = ['lid', 'dies', 'hbm', 'joints', 'interposer', 'substrate', 'bga'];

export const PARTS = {
  lid: {
    label: 'Lid and ring',
    sub: 'Seals the package',
    title: 'Lid and stiffener ring',
    what: 'The cover. Everything below is sealed under it.',
    body: [
      'This GPU draws up to 1,400 W, and nearly all of it leaves as heat through this face.',
      'The ring keeps things flat. The package is far bigger than a die, and its materials expand at different rates when hot, so it warps.',
    ],
    facts: [['Draws up to', '1,400 W', 'Nvidia']],
  },
  dies: {
    label: 'GPU dies',
    sub: 'Two, joined as one',
    title: 'Two GPU dies',
    what: 'The part that computes, and the part Nvidia designs.',
    body: [
      '208 billion transistors across two dies, joined by a 10 TB/s link so software sees one GPU.',
      'Why not one giant die? The machine can only print a fixed maximum area in one exposure, and a bigger die catches more defects. So the largest chips use two maximum-size dies side by side.',
      'Printed on TSMC’s 4NP process. The generation after it moved to 3 nm, which is why 3 nm is the tight node today.',
    ],
    facts: [
      ['Transistors', '208 billion', 'Nvidia'],
      ['Rated, in 4-bit math', '15 petaFLOPS', 'Nvidia'],
      ['Share of the build cost', 'small', 'Epoch AI'],
    ],
    who: ['nvidia', 'tsmc'],
    whoLabel: 'Designed by, printed by',
    drill: { level: 'die', label: 'Open the dies' },
  },
  hbm: {
    label: 'Memory stacks',
    sub: 'Eight, 288 GB',
    title: 'Eight memory stacks',
    what: 'High-bandwidth memory, HBM. Holds the model while it runs.',
    body: [
      '288 GB sits in eight stacks right beside the dies. The trip between memory and math is where time and energy go, so the trip is kept short.',
      'HBM is DRAM made for stacking, and takes about three times the wafer area per bit of ordinary memory.',
    ],
    facts: [
      ['Share of the build cost', 'about half', 'Epoch AI'],
      ['Output for 2027', 'already committed', 'TrendForce via TechTimes'],
    ],
    who: ['skhynix', 'samsung', 'micron'],
    whoLabel: 'Bought from',
    drill: { level: 'hbm', label: 'Open one stack' },
  },
  joints: {
    label: 'Solder joints',
    sub: 'Chip to base, base to board',
    title: 'The joints',
    what: 'Fields of tiny solder bumps: under every chip, and again under the silicon base.',
    body: [
      'Everything being joined here is already finished and tested. One bad joint scraps the dies and the memory together.',
      'Drawn far larger, and far fewer, than life.',
    ],
    facts: [['Lost to failed packaging, per GPU', 'about $1,000', 'Epoch AI']],
  },
  interposer: {
    label: 'Silicon base',
    sub: 'The W in CoWoS',
    title: 'The silicon base',
    what: 'A layer of fine wiring with bridges of silicon set into it. Dies and memory sit on it side by side and talk through it.',
    body: [
      'TSMC mounts the GPU dies and the memory stacks on this base, then mounts the base on a board. Its name for the method is CoWoS: Chip-on-Wafer-on-Substrate.',
      'TSMC is lifting capacity from over 130,000 wafers a month toward 200,000, so this step is tight but easing.',
    ],
    facts: [['World CoWoS and HBM taken by the four biggest chip designers, 2025', 'over 90%', 'Epoch AI']],
    who: ['tsmc', 'ase', 'amkor'],
    whoLabel: 'Who can do this',
  },
  substrate: {
    label: 'The board',
    sub: 'The S: substrate',
    title: 'The board',
    what: 'Trade name: the substrate. It carries power and signals between the chip and the server.',
    body: [
      'It is built from layers of insulating film, glass cloth and copper. They show edge-on along its side.',
      'The film is ABF, from Ajinomoto. The glass cloth comes from Japan’s Nittobo, with roughly 90% of the grade AI chips need.',
      'This is the next pinch: a shortfall of about 20% in those materials is expected in 2027.',
    ],
    facts: [
      ['Board size against the largest die, 2025', 'about 3 times', 'TrendForce'],
      ['By 2027 to 2028', '5 to 9 times', 'TrendForce'],
    ],
    who: ['ibiden', 'unimicron', 'ajinomoto', 'nittobo'],
    whoLabel: 'Boards, and what they are made of',
  },
  bga: {
    label: 'Solder balls',
    sub: 'Feet, to the server board',
    title: 'Solder balls',
    what: 'The package’s feet. Each one is a connection to the server board.',
    body: ['From here on it is assembly: contract manufacturers build the packaged chip into boards, servers and racks.'],
    who: ['foxconn', 'wistron', 'quanta'],
    whoLabel: 'Who does the assembly',
  },
};

export const LEVELS = {
  package: {
    crumb: 'The package',
    scale: 'Scale: centimetres. Thickness is exaggerated so the layers can be seen.',
  },
  die: {
    crumb: 'The dies',
    scale: 'Scale: millimetres.',
    title: 'Inside the dies',
    what: 'Two mirror-image dies. Point at a block to see what it does.',
    body: [
      'Each die is one tile repeated: clusters of math units around a shared cache, with the links to memory and to other chips along the edges.',
      'The layout follows Nvidia’s own floorplan figure for Blackwell Ultra.',
    ],
  },
  hbm: {
    crumb: 'A memory stack',
    scale: 'Scale: millimetres. Thickness is exaggerated.',
    title: 'Inside a memory stack',
    what: 'DRAM dies made for stacking.',
    body: [
      'Each stack is a pile of thin memory dies on a base die, wired together by connections that run straight down through the silicon.',
      'Stacking is why it is expensive. The holes drilled through each die make it larger and fewer survive, so a stack takes about three times the wafer area per bit.',
      'DRAM is also printed on wafers with EUV, but its pattern is one tiny storage cell repeated billions of times. Logic chips compute. Memory chips only store.',
    ],
    facts: [
      ['Per stack (288 GB across eight)', '36 GB', ''],
      ['Memory dies in each stack', '12', ''],
    ],
    who: ['skhynix', 'samsung', 'micron'],
    whoLabel: 'Bought from',
  },
  transistor: {
    crumb: 'One transistor',
    scale: 'Scale: nanometres. A diagram, not to scale.',
    title: 'One transistor',
    what: 'A switch with no moving parts.',
    body: [
      'A small voltage on the gate decides whether current can cross the silicon beneath it. Voltage on, and charge is pulled into the channel: current flows from source to drain. Voltage off, and the channel blocks.',
      'Billions of these switches are how a chip does math.',
    ],
    toggle: true,
  },
};

export const BLOCKS = {
  gpc: {
    title: 'Graphics processor cluster',
    what: 'Where the math happens.',
    body: [
      'Eight clusters hold the GPU’s 160 streaming multiprocessors and 640 tensor cores: twenty multiprocessors to a cluster, drawn here as tiles.',
      'This is the tile designers repeat: math units, a small fast scratchpad memory and a scheduler.',
    ],
    facts: [
      ['Streaming multiprocessors', '160', 'Nvidia'],
      ['Tensor cores', '640', 'Nvidia'],
      ['Rated, in 4-bit math', '15 petaFLOPS', 'Nvidia'],
    ],
    drill: { level: 'transistor', label: 'Zoom into one transistor' },
  },
  l2: {
    title: 'L2 cache',
    what: 'On-die memory: a small, very fast scratchpad.',
    body: ['Built from SRAM, which lives on the GPU die itself. It is much faster than the memory stacks beside the die, and holds much less.'],
  },
  hbmctl: {
    title: 'HBM controller',
    what: 'The die’s door to one memory stack.',
    body: ['Each of the eight controllers sits at the die’s edge, directly beside the stack it talks to.'],
    facts: [
      ['Memory', '288 GB', 'Nvidia'],
      ['Bandwidth', 'up to 8 TB/s', 'Nvidia'],
    ],
  },
  giga: {
    title: 'GigaThread engine',
    what: 'The scheduler.',
    body: ['Hands work out to the clusters. Its MIG control can split one GPU into several isolated ones.'],
  },
  nvdec: {
    title: 'NVDEC',
    what: 'A hardware video decoder.',
    body: ['A reminder that a GPU is a generalist. It runs any parallel math, and spends some transistors on that flexibility.'],
  },
  nvlink: {
    title: 'NVLink',
    what: 'The link to other GPUs.',
    body: ['Training ties thousands of chips into one job for weeks, so the links at the edge matter as much as the math in the middle.'],
    facts: [['To the NVLink switch', '900 GB/s each way', 'Nvidia']],
  },
  c2c: {
    title: 'NVLink-C2C',
    what: 'The link to the CPU on the same board.',
    body: ['A coherent interface between this GPU and its CPU.'],
    facts: [['CPU to GPU', '900 GB/s', 'Nvidia']],
  },
  pcie: {
    title: 'PCIe Gen 6',
    what: 'The standard connection to the host.',
    body: ['Sixteen lanes to the host CPU.'],
    facts: [['To the host', '256 GB/s', 'Nvidia']],
  },
  hbi: {
    title: 'NV-HBI',
    what: 'The seam between the two dies.',
    body: ['A die-to-die link. It is what lets two separately printed dies behave as one GPU.'],
    facts: [['Die to die', '10 TB/s', 'Nvidia']],
  },
};

export const TRANSISTOR_ORDER = ['wiring', 'gate', 'insulator', 'channel', 'sd'];

export const TRANSISTOR = {
  wiring: {
    label: 'Wiring',
    sub: 'Copper',
    title: 'Wiring',
    what: 'Copper lines stacked above, connecting transistors to each other.',
    body: ['Five countries hold 59% of copper mining capacity. China refined 48% of the world’s copper in 2025.'],
    src: 'USGS via Metal Tech News',
  },
  gate: {
    label: 'Gate',
    sub: 'Titanium nitride and tungsten',
    title: 'Gate',
    what: 'The control.',
    body: [
      'Made of titanium nitride filled with tungsten. The gold-coloured lining is the nitride; the grey fill is tungsten. It glows here when voltage is on.',
      'The tungsten arrives as a gas called WF6. China holds about 69% of tungsten capacity, and Japan’s two WF6 makers are a quarter of world output.',
    ],
    src: 'USGS via Metal Tech News; Korea Times',
    who: ['skspecialty', 'peric', 'kantodenka', 'centralglass'],
    whoLabel: 'Makers of the tungsten gas',
  },
  insulator: {
    label: 'Insulator',
    sub: 'Hafnium oxide',
    title: 'Insulator',
    what: 'A thin layer of hafnium oxide between the gate and the channel.',
    body: ['It lets the gate’s voltage act on the channel without letting current leak across.'],
  },
  channel: {
    label: 'Channel',
    sub: 'Silicon',
    title: 'Channel',
    what: 'Silicon. On means current flows, off means it does not.',
    body: ['Modern chips wrap the gate around the channel on several sides, as here, but the parts are the same.'],
  },
  sd: {
    label: 'Source and drain',
    sub: 'Where current enters and leaves',
    title: 'Source and drain',
    what: 'The two ends of the switch.',
    body: ['Current flows from source to drain, through the channel, whenever the gate allows it.'],
  },
};
