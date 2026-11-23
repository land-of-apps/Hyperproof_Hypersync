# AppMap Analyze — Hyperproof's Hypersync SDK (showcase source)

A Showcase Studio showcase, about 58 seconds, in Hyperproof's colors with the AppMap mark on every picture.

## What is here

- `showcase.yaml`: ten scenes. Captions double as the voiceover.
- `theme.yaml`: Hyperproof's colors, sampled from a screenshot of hyperproof.io (Nov 20 2026). These are estimates. The site's font was not identified, so Inter stands in.
- `graphics/`: seven graphics. Each is a React component with CSS-only animation and the AppMap mark in the corner. The first part of each is visible from the first frame.
- `assets/`: the AppMap mark and the two finding pictures. The pictures are the appmap-diagram skill's own diagrams, re-colored by `tools/brand_diagrams.py`.
- `voiceover.md`: the spoken lines with start times.
- `links.yaml`: each finding picture and the interactive diagram it should open. Fill in `hosted` once a diagram is published.

## Not done here

- No video was exported. Showcase Studio runs on Elizabeth's Mac.
- No voice is set. Pick one in Showcase Studio and use `voiceover.md`.
- The finding pictures don't link anywhere yet. `links.yaml` holds the local link and an empty hosted slot.

## To build it

Copy this folder and `showcase_settings.yaml` into the Showcase Studio library, keeping `../../diagrams/` beside it if you want the local links to work.
