import '@fontsource-variable/sofia-sans';
import '@fontsource-variable/sofia-sans-extra-condensed';
import '@fontsource-variable/sofia-sans-semi-condensed';
import './style.css';

import { ObjStage } from './three/objstage.js';
import { createGPU } from './three/gpu.js';
import { createTransistor } from './three/transistor.js';
import { createIngot } from './three/ingot.js';
import { createFab } from './three/fab.js';
import { createScanner } from './three/scanner.js';
import { createPattern } from './three/pattern.js';
import { createRack } from './three/rack.js';
import { createDatacenter } from './three/datacenter.js';
import { PLACES, ARCS } from './data/geo.js';
import { createExplorer } from './ui/explorer.js';
import { createJourney } from './ui/journey.js';
import { createParties } from './ui/parties.js';
import { initPopover } from './ui/popover.js';
import { createDetour } from './three/detour.js';
import { initDetour } from './ui/detour.js';
import { initPeeks } from './ui/peeks.js';

async function boot() {
  // Textures are drawn with the page's own typefaces, so wait for them.
  await Promise.all([
    document.fonts.load('700 40px "Sofia Sans Extra Condensed Variable"'),
    document.fonts.load('600 20px "Sofia Sans Semi Condensed Variable"'),
    document.fonts.load('400 20px "Sofia Sans Variable"'),
  ]).catch(() => {});

  // The 3D scenes need WebGL 2. Without it (an old browser, a crawler) the page keeps the
  // plain text that was built into it, and stops here.
  // (Adding ?static to the address shows that version on purpose.)
  const probe = document.createElement('canvas');
  let webgl = false;
  try {
    webgl = !!probe.getContext('webgl2') && !new URLSearchParams(location.search).has('static');
  } catch {
    webgl = false;
  }
  if (!webgl) {
    document.body.classList.add('is-static');
    return;
  }

  initPopover();

  const stage = new ObjStage(document.getElementById('obj-canvas'));
  const actors = {
    gpu: stage.add('gpu', createGPU()),
    transistor: stage.add('transistor', createTransistor()),
    ingot: stage.add('ingot', createIngot()),
    fab: stage.add('fab', createFab()),
    scanner: stage.add('scanner', createScanner()),
    pattern: stage.add('pattern', createPattern()),
    rack: stage.add('rack', createRack()),
    datacenter: stage.add('datacenter', createDatacenter()),
    detour: stage.add('detour', createDetour()),
  };
  stage.show('gpu');

  // the scenes are up: the built-in copy of the text makes way for the real page
  for (const node of document.querySelectorAll('.prerender')) node.remove();

  const explorer = createExplorer({ stage, gpu: actors.gpu, transistor: actors.transistor });
  const parties = createParties();
  const journey = createJourney({ stage, actors, explorer, places: PLACES, arcs: ARCS });
  // notes in the margin of four steps, and the side path that opens from step 10
  initPeeks();
  const detour = initDetour({ stage, journey, actor: actors.detour });

  const onResize = () => {
    stage.resize();
    journey.resize();
    parties.layout();
  };
  addEventListener('resize', onResize);
  document.fonts.ready.then(onResize);

  let last = performance.now();
  let drawn = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const time = now / 1000;
    journey.update(time, dt);
    detour?.update(time, dt);
    explorer.update(time, dt);
    stage.render(time, dt);
    journey.render(time, dt);
    if (explorer.state.active) explorer.post();
    journey.post();
    // The stage stays hidden until it has really been drawn. The first frames are slow
    // (the graphics card is being handed its shaders and textures), so the picture is
    // faded in, and its opening move started, only once those are behind it.
    if (drawn < 3 && ++drawn === 3) {
      document.body.classList.remove('is-loading');
      explorer.intro();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (import.meta.env.DEV) window.__dbg = { stage, actors, explorer, journey };
}

boot();
