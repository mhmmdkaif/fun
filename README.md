# PixelPaint

An open-source, 100% free, browser-based tool that turns a flat-color logo,
mascot, or cartoon character into a paint-by-numbers-style pixel art
template — auto-quantized palette, click-to-select regions, live recoloring,
and printable PDF/PNG/SVG export.

**Everything runs client-side.** No AI, no backend, no accounts, no API keys.
Optimized specifically for flat-color, bold-outline art — not photos.

## Getting started

```bash
npm install
npm run dev       # start the dev server
npm run build     # type-check + production build to /dist
npm run test      # run the processing-engine and editor unit tests
```

Requires Node 18+.

## Project structure

```
/src
  /processing    -> pure TS functions: resize, quantize, palette detection,
                     flood-fill, edge cleanup. Zero React/DOM dependencies
                     (besides the standard ImageData type), fully unit-tested.
  /editor        -> pixel grid canvas, tool state, undo/redo history,
                     palette add/remove/merge operations
  /export        -> PDF (jsPDF), PNG, and SVG generation
  /ui            -> shared pixel-themed components (buttons, panels, sliders)
  /pages         -> Landing, Upload, and Workspace pages
```

## Pipeline

```
Original Image
  -> Area-averaging resize to grid resolution
  -> Brightness / Contrast / Saturation
  -> Median-cut palette detection (classic quantization, not ML)
  -> Nearest-color mapping (redmean perceptual distance)
  -> Outlier cleanup (snaps isolated stray cells to their dominant neighbor)
  -> Pixel grid + palette
```

Grid resolution, adjustments, and color count changes always re-run the full
pipeline from the **original** source image, never from an already-downscaled
version, so quality never compounds.

## Editor tools

- **Select** - flood-fill click a region (tolerance-adjustable, so
  quantization noise like a 2-3-color eye can be grabbed in one click), then
  pick a palette swatch to recolor it
- **Bucket** - flood-fill and recolor in one click
- **Paint** / **Eraser** - click or drag individual cells
- **Eyedropper** - pick the active color from a cell
- Undo/redo, zoom, grid-line toggle, template/finished view toggle

## Export

- **PDF** - numbered grid + color legend + title, A4 or Letter
- **PNG** - rasterized finished art
- **SVG** - one `<rect>` per cell

## Non-goals (V1)

No AI, no photo support, no backend, no accounts, no cloud processing, no
social/sharing features. See the project spec for the full rationale.

## Deploying

This is a static site - `npm run build` outputs `/dist`, which can be
deployed to any static host (e.g. Cloudflare Pages, Netlify, GitHub Pages)
with no server-side configuration.
