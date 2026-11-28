// What the long steps say as you scroll through them: one short heading and a line or
// two for each stage of the animation. Kept apart from the scroll director so the same
// words can be written into the page's HTML when the site is built (see vite.config.js).

// What the wafer step says at each stage of making one.
export const WAFER_TEXT = {
  load: ['Load the pot', 'Chunks of ultra-pure silicon go into a quartz pot. It arrives as a solid, not a liquid.'],
  melt: [null, 'Heaters around the pot take it to about 1,420 °C, just past the point where silicon melts. Argon gas keeps the melt clean.'],
  seed: ['Touch it with a seed', 'A small crystal of silicon is lowered until it just touches the surface.'],
  pull: ['Pull, slowly', 'The seed is drawn up, turning, at less than a millimetre a minute. Silicon freezes onto it in the seed’s own pattern, so the whole thing is one crystal.'],
  lay: ['One crystal', 'The finished crystal is ground to an even 300 mm across.'],
  slice: ['Slice it', 'It is sawn into discs less than a millimetre thick.'],
  polish: ['Polish to a mirror', 'Each disc is ground, etched and polished. This is what the fab buys.'],
};

// What the lithography step says as you go round the machine and then into it.
export const SCANNER_TEXT = {
  size: ['The size of a bus', 'About 100,000 parts and two kilometres of cable. It reaches the fab in some 40 freight containers and is put together on site.'],
  laser: ['The laser is downstairs', 'The laser that powers it comes from Trumpf. It sits on the floor below the cleanroom, and its beam is carried up to the machine in a sealed tube.'],
  open: ['Take the covers off', 'Air absorbs this light, so its whole path runs in a vacuum: the source at one end, the wafer at the other.'],
  light: ['Make the light', 'About 50,000 droplets of molten tin cross the chamber every second. The laser hits each one twice, and it flashes into a plasma that gives off EUV light: 13.5 nanometres, far shorter than any light used before it.'],
  mirrors: ['No glass, only mirrors', 'Nothing transparent can focus this light, so there is not one lens. Mirrors from Zeiss steer it, each coated in over 100 layers. Scaled up to the size of Germany, their tallest bump would be about a tenth of a millimetre.'],
  print: ['Print', 'The light bounces off the mask, picks up the pattern, and lands on the wafer four times smaller. Mask and wafer slide past each other in step while it prints.'],
  end: ['About 70 a year', 'That is all of them, for every chip factory in the world. ASML expects to build just over 100 a year by 2030.'],
};

// What the pattern step says: at the die, through the zoom, and as the layers go on.
export const PATTERN_TEXT = {
  die: ['One die', 'One copy of the pattern, about as large as the machine can print in one exposure: 26 by 33 millimetres. It holds about 100 billion transistors.'],
  flat: ['The pattern is flat', 'Seen from above, this is all of it: strips and squares, the same few shapes over and over. Twenty transistors are in view.'],
  stack: ['One drawing per layer', 'Lift them apart and the pattern is a short stack of flat drawings, each printed from its own mask. A real chip has dozens.'],
  build: [null, 'Light only marks where. After each exposure the fab etches material away, or lays it down, wherever the drawing says. Then the next drawing goes on top.'],
  built: ['Flat drawings, stacked into 3D', 'Transistors at the bottom, copper wiring above. A chip like this one carries on up through as many as nineteen layers of wiring.'],
};
// What it says on the way in, by how wide the view still is (in nanometres).
export const ZOOM_TEXT = [
  [2.6e6, 'The die is blocks. Inside each purple one is a tile, repeated twenty times.'],
  [3.5e5, 'One tile: math units, a small fast scratchpad memory and a scheduler.'],
  [1.0e4, 'Blocks inside blocks. A human hair is about 70 micrometres thick.'],
  [600, 'Rows of cells, each a handful of transistors. A red blood cell is about 8 micrometres across.'],
  [0, 'Narrower than one wave of visible light, which is why printing it takes a far shorter wavelength.'],
];
export const SWITCH_TEXT = {
  arrive: ['A gate crossing a fin', 'Each crossing is one transistor. The fin stands up so the gate can wrap it on three sides. That grip is what lets a switch this small turn fully off.'],
  on: ['Voltage on: current flows', 'Charge is pulled into the fin under the gate and crosses from source to drain.'],
  off: ['Voltage off: blocked', 'The channel closes. Charge piles up at the gate and waits.'],
};
// What the data center step says, from the air down into one aisle.
export const SITE_TEXT = {
  site: ['Mostly not computers', 'The racks are in the eight buildings. Nearly everything else on the site is there to bring power in or take heat out.'],
  hall: ['One building', 'Four data halls round a utility block. Each hall draws up to 25 megawatts: about 170 racks of GPUs, with the network and cooling racks that serve them.'],
  rows: ['Take a roof off', 'Row after row of racks. Water runs to every chip in a closed loop, and the chillers outside cool it again.'],
  aisle: ['One aisle', 'Drawn with the lights off. Each cabinet is a rack like the one you just built: about a ton and a half, drawing up to 142 kilowatts.'],
};
