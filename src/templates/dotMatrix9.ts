import type { Template } from '../types.js'

interface Level {
  lit: boolean[]
  opacity: number
}

// Row-major 3x3, index 0..8 = positions 1..9 (top-left to bottom-right):
//   1 2 3
//   4 5 6
//   7 8 9
// 7 brightness levels, mixing spatial coverage (which subtiles light up) with opacity, so
// there are more distinguishable steps than a pure lit/unlit pattern ramp would give.
// Levels 2-4 (@ 50%) mirror levels 5-7 (@ 100%) with the same shape progression:
//   1: full black                     5: 2,4,6,8      @ 100%
//   2: 2,4,6,8 (cross arms) @ 50%     6: 1,3,7,9      @ 100%
//   3: 1,3,7,9 (corners)    @ 50%     7: 1,3,5,7,9    @ 100%
//   4: 1,3,5,7,9             @ 50%
const LEVELS: Level[] = [
  { lit: [false, false, false, false, false, false, false, false, false], opacity: 1 },
  { lit: [false, true, false, true, false, true, false, true, false], opacity: 0.5 },
  { lit: [true, false, true, false, false, false, true, false, true], opacity: 0.5 },
  { lit: [true, false, true, false, true, false, true, false, true], opacity: 0.5 },
  { lit: [false, true, false, true, false, true, false, true, false], opacity: 1 },
  { lit: [true, false, true, false, false, false, true, false, true], opacity: 1 },
  { lit: [true, false, true, false, true, false, true, false, true], opacity: 1 },
]

export interface DotMatrix9Options {
  /** Fill color for lit subtiles. Defaults to `'#ffffff'`. */
  litColor?: string
  /** 0..1 amount of luminance-bucket noise, to avoid a too-mechanical pattern grid. Defaults to `0.06`. */
  jitter?: number
  /**
   * 0..1 fraction of subtile size left as a gap between subtiles (and between cells).
   * Defaults to `0.25` — at small `resolution` values a subtile can be just a few
   * pixels wide, so the gap needs a fairly large fraction to still render as a
   * visible border rather than rounding away to a sub-pixel line.
   */
  gap?: number
}

// Deterministic per-pixel "noise" (sine hash, a classic shader dithering trick) — the closest
// a pure (r,g,b) => Pixel function can get to jitter without cell coordinates or RNG state.
function pseudoRandom(r: number, g: number, b: number): number {
  const n = Math.sin(r * 12.9898 + g * 78.233 + b * 37.719) * 43758.5453
  return n - Math.floor(n)
}

/**
 * 3x3 dot-matrix halftone: each cell is split into 9 subtiles, and luminance picks one of 7
 * fixed brightness levels (see `LEVELS` above) — spatial lit patterns combined with opacity,
 * like a physical LED/VFD dot-matrix display. Lit subtiles are a flat `litColor` at that
 * level's opacity; unlit subtiles and the cell background are always transparent.
 */
export function createDotMatrix9(options: DotMatrix9Options = {}): Template {
  const { litColor = '#ffffff', jitter = 0.06, gap = 0.25 } = options

  const dotMatrix9: Template = (r, g, b) => {
    // perceived luminance — weights match human eye sensitivity
    const luminance = 0.299 * r + 0.587 * g + 0.114 * b
    const noise = jitter * (pseudoRandom(r, g, b) - 0.5)
    const t = Math.min(1, Math.max(0, luminance / 255 + noise))

    const level = LEVELS[Math.min(LEVELS.length - 1, Math.floor(t * LEVELS.length))]

    return { lit: level.lit, color: litColor, background: 'transparent', opacity: level.opacity }
  }
  dotMatrix9.meta = { shape: 'nonuple', tileGap: gap }

  return dotMatrix9
}

const dotMatrix9: Template = createDotMatrix9()

export default dotMatrix9
