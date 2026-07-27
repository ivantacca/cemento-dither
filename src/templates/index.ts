import ascii from './ascii.js'
import analog from './analog.js'
import sorted from './sorted.js'
import lowres from './lowres.js'
import lowresInvertedAscii from './lowresInvertedAscii.js'
import asciiMatrix, { createAsciiMatrix } from './asciiMatrix.js'
import dotMatrix9, { createDotMatrix9 } from './dotMatrix9.js'
import type { Template } from '../types.js'

export const templates: Record<string, Template> = {
  ascii,
  analog,
  sorted,
  lowres,
  lowresInvertedAscii,
  asciiMatrix,
  dotMatrix9,
}

export const TEMPLATE_NAMES = Object.keys(templates)

export {
  ascii,
  analog,
  sorted,
  lowres,
  lowresInvertedAscii,
  asciiMatrix,
  createAsciiMatrix,
  dotMatrix9,
  createDotMatrix9,
}
