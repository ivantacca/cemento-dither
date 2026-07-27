import type { CanvasContext2D, NonuplePixel, Pixel, RenderFont, Template } from './types.js'

export const DEFAULT_FONT: Required<RenderFont> = { family: 'Space Mono', weight: 400 }

export interface RenderTemplateOptions {
  resolution: number
  /** Output scale relative to `imageData`'s size. `ctx`'s canvas must already be sized to width*scale x height*scale. */
  scale?: number
  /** Font to draw glyphs with. Defaults to `template.meta`'s font, then `{ family: 'Space Mono', weight: 400 }`. */
  font?: RenderFont
}

/**
 * Draws `imageData` through `template` onto `ctx`, one glyph per `resolution`-sized cell.
 * Shared by the ffmpeg pipeline (per-frame, offscreen) and any live preview a consumer builds
 * (same loop, same math — only the target canvas/context differs).
 *
 * Does not itself wait for the resolved font to finish loading — callers building a live
 * preview should `await ensureFontLoaded(...)` first; `processVideo` does this internally.
 */
export function renderTemplateToContext(
  imageData: ImageData,
  template: Template,
  { resolution, scale = 1, font }: RenderTemplateOptions,
  ctx: CanvasContext2D
): void {
  const { width, height, data } = imageData
  const scaleX = scale
  const scaleY = scale
  const isNonuple = template.meta?.shape === 'nonuple'

  const fontScale = template.meta?.fontScale ?? 1
  const fontWeight = font?.weight ?? template.meta?.fontWeight ?? DEFAULT_FONT.weight
  const fontFamily = font?.family ?? template.meta?.fontFamily ?? DEFAULT_FONT.family
  if (!isNonuple) ctx.font = `${fontWeight} ${resolution * scale * fontScale}px "${fontFamily}"`

  for (let y = 0; y < height; y += resolution) {
    for (let x = 0; x < width; x += resolution) {
      const idx = (y * width + x) * 4
      const cellX = x * scaleX
      const cellY = y * scaleY
      const cellW = resolution * scaleX
      const cellH = resolution * scaleY

      if (isNonuple) {
        const pixel = template(data[idx], data[idx + 1], data[idx + 2]) as NonuplePixel

        ctx.globalAlpha = 1
        ctx.fillStyle = pixel.background
        ctx.fillRect(cellX, cellY, cellW, cellH)

        const subW = cellW / 3
        const subH = cellH / 3
        const tileGap = template.meta?.tileGap ?? 0
        const gapW = subW * tileGap
        const gapH = subH * tileGap
        ctx.fillStyle = pixel.color
        ctx.globalAlpha = pixel.opacity ?? 1
        for (let i = 0; i < 9; i++) {
          if (!pixel.lit[i]) continue
          ctx.fillRect(
            cellX + (i % 3) * subW + gapW / 2,
            cellY + Math.floor(i / 3) * subH + gapH / 2,
            Math.max(0, subW - gapW),
            Math.max(0, subH - gapH)
          )
        }
        ctx.globalAlpha = 1
        continue
      }

      const pixel = template(data[idx], data[idx + 1], data[idx + 2]) as Pixel

      ctx.fillStyle = pixel.background
      ctx.fillRect(cellX, cellY, cellW, cellH)

      ctx.fillStyle = pixel.color
      const metrics = ctx.measureText(pixel.char)
      const textHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent
      const textX = cellX + (cellW - metrics.width) / 2
      const textY = cellY + (cellH + textHeight) / 2 - metrics.actualBoundingBoxDescent
      ctx.fillText(pixel.char, textX, textY)
    }
  }
}
