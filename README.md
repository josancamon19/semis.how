# GPU, dissected

An interactive explainer of how an AI GPU is made: from sand to a packaged chip in a rack.

- **The GPU**: a 3D Nvidia B300 package you can take apart layer by layer, then open down to the die floorplan and a single transistor.
- **The journey**: a scroll story on a globe that follows each part from its source (rock, ultra-pure silicon, wafers, the EUV machine, the design, memory, the board) and zooms into each step.
- **Who makes it**: every stage of the chain with its leading companies, their rough share of the world, market value and listing.

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Where things live

| Path | What it holds |
| --- | --- |
| `src/data/story.js` | The journey: text, figures and globe choreography for each step |
| `src/data/parts.js` | What each part of the GPU, die and transistor is |
| `src/data/companies.js` | Stages, companies, listings and owners |
| `src/data/shares.js` | Each company's website and rough world share, with sources |
| `src/data/market.js` | Market value, stock-quote links and map positions |
| `src/data/geo.js` | Places and routes on the globe |
| `src/three/` | The 3D scenes (GPU, transistor, crystal puller, EUV scanner, rack, globe) |
| `src/ui/` | Scroll director, explorer, diagram and company popover |

Figures come from the research notes behind the page. Their sources are kept in the data files (the `src` fields and the third item of each fact) and in the company popover, not shown beside the text. Company data was checked on 26 November 2026; shares are rough, and their basis differs from stage to stage.
