import type { Template } from '../types.js'

// Row-major 3x3, index 0..8 = positions 1..9 (top-left to bottom-right).
// Level 1: dark. 2: center only. 3: cross (no center). 4: cross + center. 5: all lit.
const LIT_PATTERNS: boolean[][] = [
  [false, false, false, false, false, false, false, false, false],
  [false, false, false, false, true, false, false, false, false],
  [false, true, false, true, false, true, false, true, false],
  [false, true, false, true, true, true, false, true, false],
  [true, true, true, true, true, true, true, true, true],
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
 * 3x3 dot-matrix halftone: each cell is split into 9 subtiles, and luminance picks one of 5
 * fixed lit patterns (dark -> center dot -> cross -> cross+center -> fully lit), like a
 * physical LED/VFD dot-matrix display. Lit subtiles are a flat `litColor`; unlit subtiles and
 * the cell background are always transparent.
 */
export function createDotMatrix9(options: DotMatrix9Options = {}): Template {
  const { litColor = '#ffffff', jitter = 0.06, gap = 0.25 } = options

  const dotMatrix9: Template = (r, g, b) => {
    // perceived luminance — weights match human eye sensitivity
    const luminance = 0.299 * r + 0.587 * g + 0.114 * b
    const noise = jitter * (pseudoRandom(r, g, b) - 0.5)
    const t = Math.min(1, Math.max(0, luminance / 255 + noise))

    const lit = LIT_PATTERNS[Math.min(LIT_PATTERNS.length - 1, Math.floor(t * LIT_PATTERNS.length))]

    return { lit, color: litColor, background: 'transparent' }
  }
  dotMatrix9.meta = { shape: 'nonuple', tileGap: gap }

  return dotMatrix9
}

const dotMatrix9: Template = createDotMatrix9()

export default dotMatrix9
