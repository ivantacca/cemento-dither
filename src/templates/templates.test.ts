import { describe, expect, it } from 'vitest'
import { templates, TEMPLATE_NAMES, createAsciiMatrix, createDotMatrix9 } from './index.js'

describe('templates', () => {
  it('exposes all 7 templates', () => {
    expect(TEMPLATE_NAMES.sort()).toEqual(
      ['analog', 'ascii', 'asciiMatrix', 'dotMatrix9', 'lowres', 'lowresInvertedAscii', 'sorted'].sort()
    )
  })

  it.each(TEMPLATE_NAMES)('%s returns a valid pixel for black and white input', (name) => {
    const template = templates[name]
    for (const [r, g, b] of [[0, 0, 0], [255, 255, 255]] as const) {
      const pixel = template(r, g, b)
      expect(typeof pixel.color).toBe('string')
      expect(typeof pixel.background).toBe('string')
      if (template.meta?.shape === 'nonuple') {
        expect(Array.isArray((pixel as { lit: boolean[] }).lit)).toBe(true)
        expect((pixel as { lit: boolean[] }).lit).toHaveLength(9)
      } else {
        expect(typeof (pixel as { char: string }).char).toBe('string')
      }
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

  it('asciiMatrix maps black to a space on a transparent (neutral) background', () => {
    const pixel = templates.asciiMatrix(0, 0, 0) as { char: string; background: string }
    expect(pixel.char).toBe(' ')
    expect(pixel.background).toBe('transparent')
  })

  it('asciiMatrix maps white to the largest (full block) tile glyph', () => {
    expect((templates.asciiMatrix(255, 255, 255) as { char: string }).char).toBe('█')
  })

  it('asciiMatrix (no jitter) maps luminance to the amber duotone gradient endpoints', () => {
    const stable = createAsciiMatrix({ jitter: 0 })
    expect(stable(0, 0, 0).color).toBe('rgb(122,61,0)') // tileColorStart, #7a3d00
    expect(stable(255, 255, 255).color).toBe('rgb(255,204,51)') // tileColorEnd, #ffcc33
  })

  it('createAsciiMatrix honors custom start/end palette colors', () => {
    const custom = createAsciiMatrix({ tileColorStart: '#000000', tileColorEnd: '#00ff00', jitter: 0 })
    expect(custom(255, 255, 255).color).toBe('rgb(0,255,0)')
    expect(custom(0, 0, 0).color).toBe('rgb(0,0,0)')
  })

  it('dotMatrix9 maps black to the fully-dark 3x3 pattern', () => {
    const pixel = templates.dotMatrix9(0, 0, 0) as { lit: boolean[]; background: string }
    expect(pixel.lit).toEqual([false, false, false, false, false, false, false, false, false])
    expect(pixel.background).toBe('transparent')
  })

  it('dotMatrix9 maps white to the fully-lit 3x3 pattern', () => {
    const pixel = templates.dotMatrix9(255, 255, 255) as { lit: boolean[] }
    expect(pixel.lit).toEqual([true, true, true, true, true, true, true, true, true])
  })

  it('dotMatrix9 (no jitter) maps mid brightness to the center-dot pattern', () => {
    const stable = createDotMatrix9({ jitter: 0 })
    // luminance/255 ~= 0.3 falls in the second of 5 buckets (center-only)
    const pixel = stable(77, 77, 77) as { lit: boolean[] }
    expect(pixel.lit).toEqual([false, false, false, false, true, false, false, false, false])
  })

  it('createDotMatrix9 honors a custom lit color', () => {
    const custom = createDotMatrix9({ litColor: '#00ff00', jitter: 0 })
    expect(custom(255, 255, 255).color).toBe('#00ff00')
  })

  it('dotMatrix9 defaults to a 0.12 tile gap so subtiles/cells never touch', () => {
    expect(templates.dotMatrix9.meta?.tileGap).toBe(0.12)
  })

  it('createDotMatrix9 honors a custom gap, including zero', () => {
    expect(createDotMatrix9({ gap: 0.3 }).meta?.tileGap).toBe(0.3)
    expect(createDotMatrix9({ gap: 0 }).meta?.tileGap).toBe(0)
  })
})
