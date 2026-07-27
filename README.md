# cemento-dither

Dithering, synthetization and ASCII-art video effects, powered by [ffmpeg-wasm](https://github.com/ffmpegwasm/ffmpeg.wasm).

This package is the shared core extracted from [cemento-dither-app](https://github.com/ivantacca/cemento-dither-app). It contains the per-pixel render "templates" (`ascii`, `analog`, `sorted`, `lowres`, `lowresInvertedAscii`, `asciiMatrix`, `dotMatrix9`) and the ffmpeg pipeline that applies one of them to every frame of a video, but it does **not** manage ffmpeg-wasm's lifecycle itself.

## Why you bring your own FFmpeg instance

Apps that already use ffmpeg-wasm elsewhere (for trimming, joining, etc.) shouldn't end up with a second ffmpeg-wasm instance/wasm download just to use this package. So `@ffmpeg/ffmpeg` and `@ffmpeg/util` are **peerDependencies**, not dependencies, and every function here takes an already-loaded `FFmpeg` instance as a parameter instead of creating one.

- If your app already has an `FFmpeg` singleton, just pass it in.
- If it doesn't yet, use the optional `loadFFmpeg()` helper exported here.

This package is published as ESM only. From a CommonJS file, load it with a dynamic `import()` (`const { templates } = await import('cemento-dither')`) rather than `require()`.

## Why you bring your own fonts

This package owns font *mechanics* only — accepting a `font` option at render time and letting you wait for it to be ready before drawing. It does **not** know about Google Fonts (or any other catalog): there's no bundled font list and no picker UI here. Loading the actual font (a Google Fonts `<link>`, a self-hosted `@font-face`, or the `FontFace` API) is entirely up to your app; `ensureFontLoaded` just waits for whatever you've already registered.

## Install

```json
{
  "dependencies": {
    "cemento-dither": "github:ivantacca/cemento-dither#main"
  }
}
```

## Usage

```ts
import { processVideo, templates } from 'cemento-dither'

// `ffmpeg` is an FFmpeg instance you already created and loaded.
const outputBlob = await processVideo({
  ffmpeg,
  file: videoFile,           // File | Blob
  template: templates.ascii, // or templates.analog / sorted / lowres / lowresInvertedAscii / asciiMatrix / dotMatrix9
  resolution: 10,            // pixel-block size
  scale: 1,                  // output upscale factor
  font: { family: 'JetBrains Mono', weight: 400 }, // optional — defaults to Space Mono 400
  onPhase: (phase) => console.log(phase),         // 'extracting' | 'processing' | 'encoding'
  onProgress: (current, total) => console.log(current, total),
})
```

`processVideo` awaits `ensureFontLoaded` for you internally before rendering any frame, so as long as your app has already added the font's stylesheet/`FontFace` to the page, you don't need to do anything else.

### If you don't have an FFmpeg instance yet

```ts
import { loadFFmpeg, processVideo, templates } from 'cemento-dither'

const ffmpeg = await loadFFmpeg({
  coreURL: '/ffmpeg/ffmpeg-core.js',
  wasmURL: '/ffmpeg/ffmpeg-core.wasm',
})

const outputBlob = await processVideo({ ffmpeg, file, template: templates.ascii, resolution: 10, scale: 1 })
```

### Live/single-frame preview

`renderTemplateToContext` is the same per-pixel render loop `processVideo` uses internally, exposed for building an instant preview (e.g. scrubbing a timeline) without invoking ffmpeg at all. Unlike `processVideo`, it's synchronous and does **not** wait for the font itself — call `ensureFontLoaded` first if you're switching fonts on the fly:

```ts
import { ensureFontLoaded, renderTemplateToContext } from 'cemento-dither'

await ensureFontLoaded('JetBrains Mono', 400)

canvas.width = width * scale
canvas.height = height * scale
renderTemplateToContext(
  imageData,
  templates.ascii,
  { resolution: 10, scale: 1, font: { family: 'JetBrains Mono', weight: 400 } },
  canvas.getContext('2d')
)
```

### Pixel-matrix halftone (`asciiMatrix`)

`asciiMatrix` renders a square-tile halftone: a block-shading glyph per cell (` `, `░`, `▒`, `▓`, `█`) over a duotone amber gradient — luminance drives both how "filled" the tile looks and where its color falls between a dark and a bright amber. It never paints a background (`background` is always `'transparent'`) so it composites over whatever's underneath. Use it like any other template (`templates.asciiMatrix`), or build a customized one with `createAsciiMatrix`:

```ts
import { createAsciiMatrix, renderTemplateToContext } from 'cemento-dither'

const asciiMatrix = createAsciiMatrix({
  tileColorStart: '#7a3d00', // dimmest visible tile
  tileColorEnd: '#fff2cc',   // brightest tile
  jitter: 0.06,              // 0..1 — luminance-bucket noise, breaks up mechanical banding
  maxTileScale: 1,           // biggest tile glyph's size relative to its cell
})

renderTemplateToContext(imageData, asciiMatrix, { resolution: 10, scale: 1 }, ctx)
```

### 3x3 dot-matrix halftone (`dotMatrix9`)

`dotMatrix9` splits each cell into a literal 3×3 grid of 9 subtiles instead of drawing a glyph — luminance picks one of 7 fixed brightness levels, like a physical LED/VFD dot-matrix display doing ordered dithering. Each level mixes *which* subtiles light up with *how opaque* they are, for more distinguishable steps than a pure lit/unlit pattern would give:

| Level | Lit positions (1-9, row-major) | Opacity |
| --- | --- | --- |
| 1 (darkest) | none | — |
| 2 | 2,4,6,8 (cross arms) | 50% |
| 3 | 1,3,7,9 (corners) | 50% |
| 4 | 1,3,5,7,9 (corners + center) | 50% |
| 5 | 2,4,6,8 (cross arms) | 100% |
| 6 | 1,3,7,9 (corners) | 100% |
| 7 (brightest) | 1,3,5,7,9 (corners + center) | 100% |

Lit subtiles are filled with a flat `litColor` (white by default) at that level's opacity; unlit subtiles and the cell background are always transparent. Each lit subtile is inset by `gap` on every side, so subtiles never touch each other — either within a cell or across a cell boundary. Because this isn't glyph-based, it sets `.meta.shape = 'nonuple'`, which both `renderTemplateToContext` and `renderTemplateToSVG` recognize and render as 9 small rects per cell instead of text (opacity via canvas `globalAlpha` / SVG `fill-opacity`). Use it like any other template (`templates.dotMatrix9`), or customize it with `createDotMatrix9`:

```ts
import { createDotMatrix9, renderTemplateToContext } from 'cemento-dither'

const dotMatrix9 = createDotMatrix9({
  litColor: '#ffffff', // fill color for lit subtiles
  jitter: 0.06,        // 0..1 — luminance-bucket noise, breaks up mechanical banding
  gap: 0.25,           // 0..1 — fraction of subtile size left as a gap between subtiles and cells
})

renderTemplateToContext(imageData, dotMatrix9, { resolution: 12, scale: 1 }, ctx)
```

## API

- `templates: Record<string, Template>` — the 7 built-in templates, keyed by name.
- `TEMPLATE_NAMES: string[]` — `Object.keys(templates)`.
- `createAsciiMatrix(options?: AsciiMatrixOptions): Template` — builds a customized `asciiMatrix` template (`tileColorStart`, `tileColorEnd`, `jitter`, `maxTileScale`, all optional).
- `createDotMatrix9(options?: DotMatrix9Options): Template` — builds a customized `dotMatrix9` template (`litColor`, `jitter`, `gap`, all optional).
- `processVideo(options: ProcessVideoOptions): Promise<Blob>` — runs extract → per-frame render → re-encode against the given `ffmpeg` instance, waits for `font` to be ready, and returns the output mp4 as a `Blob`.
- `renderTemplateToContext(imageData, template, { resolution, scale, font }, ctx)` — draws one frame through a template onto any 2D canvas context.
- `ensureFontLoaded(family: string, weight?: number): Promise<void>` — waits for a font already registered on the page (via `<link>`, `@font-face`, or `FontFace`) to be ready for Canvas2D. Does not fetch or register fonts itself.
- `loadFFmpeg({ coreURL, wasmURL }): Promise<FFmpeg>` — optional convenience loader.
- `DEFAULT_FONT: RenderFont` — `{ family: 'Space Mono', weight: 400 }`, the fallback used when no `font` option and no template `meta` apply.

A `Template` is `(r: number, g: number, b: number) => Pixel | NonuplePixel`, optionally with a static `.meta` (`fontScale`, `fontWeight`, `fontFamily`, `shape`) used as a template-level fallback default when no render-time `font` option is passed. Most templates return a `Pixel` (`{ char, color, background }`, drawn as one glyph per cell) — the render-time `font` option always wins over `.meta`'s font hints when provided. A template with `.meta.shape === 'nonuple'` instead returns a `NonuplePixel` (`{ lit: boolean[9], color, background, opacity? }`), drawn as up to 9 small rects per cell — `opacity` (0..1, defaults to `1`) is applied to lit subtiles only.

## Development

```
npm install
npm run build      # tsup -> dist/ (ESM + .d.ts)
npm run typecheck
npm test
```

`dist/` is committed to the repo so that consumers installing this package as a git dependency (`github:ivantacca/cemento-dither#main`) get working compiled output without needing to run a build at install time. **When you change anything under `src/`, run `npm run build` and commit the updated `dist/` in the same commit** — never hand-edit `dist/`. CI fails if the committed `dist/` doesn't match a fresh build.

## License

MIT
