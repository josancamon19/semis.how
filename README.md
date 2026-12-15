# semis.how

An interactive explainer of how an AI GPU is made: from sand to a packaged chip, to the rack, to the data center where it is switched on. Published at [semis.how](https://semis.how).

- **The GPU**: a 3D Nvidia B300 package you can take apart layer by layer, then open down to the die floorplan and a single transistor.
- **The journey**: a scroll story in twenty steps. A globe follows each part from its source (rock, ultra-pure silicon, wafers, the EUV machine, the design, memory, the board), and object scenes go inside: the crystal puller, the lithography machine, the printed pattern from a whole die down to one switch, the rack, a data center in Texas, and a language model writing its answer a token at a time.
- **Who makes it**: every stage of the chain with its leading companies, their rough share of the world, market value and listing, then a chart of where the market value sits.

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Publish it

The site is static. It is hosted on Firebase Hosting, in the `semishow` project:

```sh
npm run build
firebase deploy --only hosting
```

## Search engines

The page's text is built by scripts beside 3D scenes that need WebGL, which a crawler may not run. So `vite.config.js` writes the same words into `index.html` when the site is built: every step, every part, every stage and company. The scripts take that copy away once the scenes are up. Add `?static` to the address to see the text-only version a crawler gets.

The build also writes `sitemap.xml`. `public/` holds `robots.txt`, the icons, the web manifest and `og.png`, the picture shown when the link is shared (a 1200 by 630 capture of the hero with the GPU taken apart). The title, description, share tags and structured data are in the head of `index.html`.

## Where things live

| Path | What it holds |
| --- | --- |
| `src/data/story.js` | The journey: text, figures and globe choreography for each step |
| `src/data/readouts.js` | What the long steps say as they are scrolled through |
| `src/data/parts.js` | What each part of the GPU, die and transistor is |
| `src/data/companies.js` | Stages, companies, listings and owners |
| `src/data/shares.js` | Each company's website and rough world share, with sources |
| `src/data/market.js`, `market-data.js` | Market value, stock-quote links, private valuations and map positions |
| `src/data/geo.js` | Places and routes on the globe |
| `src/three/` | The 3D scenes (GPU, crystal puller, EUV scanner, printed pattern and transistor, rack, data center, globe) |
| `src/ui/` | Scroll director, explorer, diagram and company popover |

Figures come from the research notes behind the page. Their sources are kept in the data files (the `src` fields and the third item of each fact) and in the company popover, not shown beside the text. Company data was checked on 26 November 2026, and market values are at the close on 14 December 2026; shares are rough, and their basis differs from stage to stage. The 3D scenes are diagrams: the notes on each step say what is simplified.
