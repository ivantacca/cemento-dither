import { describe, expect, it } from 'vitest'
import { templates, TEMPLATE_NAMES, createPixelMatrix } from './index.js'

describe('templates', () => {
  it('exposes all 6 templates', () => {
    expect(TEMPLATE_NAMES.sort()).toEqual(
      ['analog', 'ascii', 'lowres', 'lowresInvertedAscii', 'pixelMatrix', 'sorted'].sort()
    )
  })

  it.each(TEMPLATE_NAMES)('%s returns a valid pixel for black and white input', (name) => {
    const template = templates[name]
    for (const [r, g, b] of [[0, 0, 0], [255, 255, 255]] as const) {
      const pixel = template(r, g, b)
      expect(typeof pixel.char).toBe('string')
      expect(typeof pixel.color).toBe('string')
      expect(typeof pixel.background).toBe('string')
    }
  })

  it('ascii maps black to a space on black background', () => {
    expect(templates.ascii(0, 0, 0)).toEqual({ char: ' ', color: 'white', background: 'black' })
  })

  it('lowres echoes the input rgb as the background', () => {
    expect(templates.lowres(10, 20, 30)).toEqual({
      char: ' ',
      color: 'transparent',
      background: 'rgb(10,20,30)',
    })
  })

  it('lowresInvertedAscii no longer hardcodes a font — font is a render-time option now', () => {
    expect(templates.lowresInvertedAscii.meta).toBeUndefined()
  })

  it('pixelMatrix maps black to a space on a transparent (neutral) background', () => {
    const pixel = templates.pixelMatrix(0, 0, 0)
    expect(pixel.char).toBe(' ')
    expect(pixel.background).toBe('transparent')
  })

  it('pixelMatrix maps white to the largest (full block) tile glyph', () => {
    expect(templates.pixelMatrix(255, 255, 255).char).toBe('█')
  })

  it('pixelMatrix (no jitter) maps luminance to the amber duotone gradient endpoints', () => {
    const stable = createPixelMatrix({ jitter: 0 })
    expect(stable(0, 0, 0).color).toBe('rgb(122,61,0)') // tileColorStart, #7a3d00
    expect(stable(255, 255, 255).color).toBe('rgb(255,204,51)') // tileColorEnd, #ffcc33
  })

  it('createPixelMatrix honors custom start/end palette colors', () => {
    const custom = createPixelMatrix({ tileColorStart: '#000000', tileColorEnd: '#00ff00', jitter: 0 })
    expect(custom(255, 255, 255).color).toBe('rgb(0,255,0)')
    expect(custom(0, 0, 0).color).toBe('rgb(0,0,0)')
  })
})
