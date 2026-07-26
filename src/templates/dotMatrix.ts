import type { Template } from '../types.js'

const DOT_GLYPHS = [' ', '.', '·', '•', '●']

export interface DotMatrixOptions {
  /** Cell background for dark/no-dot areas. Defaults to a near-black amber, `'#1a0f00'`. */
  backgroundColor?: string
  /** Dot color at the darkest visible brightness. Defaults to `'#7a3d00'`. */
  dotColorStart?: string
  /** Dot color at full brightness. Defaults to `'#ffcc33'`. */
  dotColorEnd?: string
  /** 0..1 amount of luminance-bucket noise, to avoid a too-mechanical dot grid. Defaults to `0.06`. */
  jitter?: number
  /** Scales the largest dot glyph relative to its cell (wired to `template.meta.fontScale`). Defaults to `1.1`. */
  maxDotScale?: number
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function lerpColor(start: string, end: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(start)
  const [r2, g2, b2] = hexToRgb(end)
  const r = Math.round(r1 + (r2 - r1) * t)
  const g = Math.round(g1 + (g2 - g1) * t)
  const b = Math.round(b1 + (b2 - b1) * t)
  return `rgb(${r},${g},${b})`
}

// Deterministic per-pixel "noise" (sine hash, a classic shader dithering trick) — the closest
// a pure (r,g,b) => Pixel function can get to jitter without cell coordinates or RNG state.
function pseudoRandom(r: number, g: number, b: number): number {
  const n = Math.sin(r * 12.9898 + g * 78.233 + b * 37.719) * 43758.5453
  return n - Math.floor(n)
}

/**
 * Dot-matrix / stippling halftone: luminance drives both dot size (via the glyph ramp,
 * biggest scaled up through `.meta.fontScale`) and a duotone amber gradient color, over a
 * near-black background — an LED-matrix / thermal-camera look.
 */
export function createDotMatrix(options: DotMatrixOptions = {}): Template {
  const {
    backgroundColor = '#1a0f00',
    dotColorStart = '#7a3d00',
    dotColorEnd = '#ffcc33',
    jitter = 0.06,
    maxDotScale = 1.1,
  } = options

  const dotMatrix: Template = (r, g, b) => {
    // perceived luminance — weights match human eye sensitivity
    const luminance = 0.299 * r + 0.587 * g + 0.114 * b
    const noise = jitter * (pseudoRandom(r, g, b) - 0.5)
    const t = Math.min(1, Math.max(0, luminance / 255 + noise))

    const char = DOT_GLYPHS[Math.min(DOT_GLYPHS.length - 1, Math.floor(t * DOT_GLYPHS.length))]
    const color = lerpColor(dotColorStart, dotColorEnd, t)

    return { char, color, background: backgroundColor }
  }
  dotMatrix.meta = { fontScale: maxDotScale }

  return dotMatrix
}

const dotMatrix: Template = createDotMatrix()

export default dotMatrix
