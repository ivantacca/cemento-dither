import type { FFmpeg } from '@ffmpeg/ffmpeg'

export interface Pixel {
  char: string
  color: string
  background: string
}

/** A 3x3 grid of subtiles (row-major, index 0..8 = top-left..bottom-right) instead of a glyph. */
export interface NonuplePixel {
  lit: boolean[]
  color: string
  background: string
  /** 0..1 opacity applied to lit subtiles. Defaults to `1` (fully opaque) when omitted. */
  opacity?: number
}

export interface TemplateMeta {
  fontScale?: number
  fontWeight?: number
  fontFamily?: string
  /** `'nonuple'` templates return a `NonuplePixel` (9 subtiles) instead of a glyph `Pixel`. Defaults to `'glyph'`. */
  shape?: 'glyph' | 'nonuple'
  /** For `'nonuple'` templates: 0..1 fraction of subtile size left as a gap between subtiles. Defaults to `0`. */
  tileGap?: number
}

/**
 * A template maps a raw RGB pixel to a render unit — a glyph `Pixel` by default, or a 3x3
 * `NonuplePixel` when `.meta.shape === 'nonuple'`. Optional `.meta` also tunes font rendering.
 */
export type Template = ((r: number, g: number, b: number) => Pixel | NonuplePixel) & { meta?: TemplateMeta }

export type Phase = 'extracting' | 'processing' | 'encoding'

/** A render-time font choice. `weight` defaults to 400 when omitted. */
export interface RenderFont {
  family: string
  weight?: number
}

export interface ProcessVideoOptions {
  /** Caller-owned FFmpeg instance — already loaded. This package never creates or loads its own. */
  ffmpeg: FFmpeg
  file: Blob
  template: Template
  resolution: number
  scale: number
  /** Font to draw glyphs with. Defaults to `{ family: 'Space Mono', weight: 400 }`. */
  font?: RenderFont
  onPhase?: (phase: Phase) => void
  onProgress?: (current: number, total: number) => void
}

export type CanvasContext2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
