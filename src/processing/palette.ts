import type { RGBAImage } from './resize'
import type { PaletteColor, RGB } from './types'

// Classic median-cut color quantization (the same family of algorithm used
// for GIF palette generation) — not machine learning. Groups pixels by
// area/frequency (weighted by how many pixels fall in each box), so a large
// flat-color region dominates over scattered anti-aliasing noise.

interface ColorSample extends RGB {
  weight: number // how many source pixels this sample represents
}

interface Box {
  samples: ColorSample[]
}

/**
 * Detects up to maxColors dominant colors from an RGBA image via median-cut.
 * Transparent pixels (alpha < 16) are ignored.
 */
export function detectPalette(img: RGBAImage, maxColors: number): PaletteColor[] {
  const samples = collectSamples(img)
  if (samples.length === 0) {
    return [{ r: 255, g: 255, b: 255, code: 'A' }]
  }

  let boxes: Box[] = [{ samples }]

  while (boxes.length < maxColors) {
    // Pick the box with the largest color range (weighted) to split.
    let boxToSplitIdx = -1
    let largestRange = -1
    let splitChannel: 'r' | 'g' | 'b' = 'r'

    boxes.forEach((box, idx) => {
      if (box.samples.length < 2) return
      const { channel, range } = widestChannel(box.samples)
      if (range > largestRange) {
        largestRange = range
        boxToSplitIdx = idx
        splitChannel = channel
      }
    })

    if (boxToSplitIdx === -1 || largestRange === 0) break // nothing left worth splitting

    const box = boxes[boxToSplitIdx]
    const sorted = [...box.samples].sort((a, b) => a[splitChannel] - b[splitChannel])

    // Split at the weighted median so each half represents roughly equal
    // pixel area, not just an equal count of distinct samples.
    const totalWeight = sorted.reduce((s, c) => s + c.weight, 0)
    let acc = 0
    let splitIdx = 1
    for (let i = 0; i < sorted.length; i++) {
      acc += sorted[i].weight
      if (acc >= totalWeight / 2) {
        splitIdx = Math.max(1, i + 1)
        break
      }
    }
    if (splitIdx >= sorted.length) splitIdx = sorted.length - 1

    const boxA: Box = { samples: sorted.slice(0, splitIdx) }
    const boxB: Box = { samples: sorted.slice(splitIdx) }

    boxes.splice(boxToSplitIdx, 1, boxA, boxB)
  }

  const colors: (RGB & { area: number })[] = boxes.map((box) => averageColor(box.samples))

  // Sort by area (dominant color first) — helps stable, predictable code
  // assignment and a nicer default swatch order.
  colors.sort((a, b) => b.area - a.area)

  return assignCodes(colors)
}

function collectSamples(img: RGBAImage): ColorSample[] {
  // Bucket into a coarse histogram first (reduces to at most 32^3 buckets)
  // so median-cut operates on weighted representative samples by area,
  // rather than naive per-pixel frequency which can overweight noise from
  // dithering/anti-aliasing at edges.
  const BUCKET_BITS = 5 // 32 levels per channel
  const shift = 8 - BUCKET_BITS
  const buckets = new Map<number, ColorSample>()

  for (let i = 0; i < img.data.length; i += 4) {
    const a = img.data[i + 3]
    if (a < 16) continue // skip near-transparent pixels
    const r = img.data[i]
    const g = img.data[i + 1]
    const b = img.data[i + 2]
    const key =
      (r >> shift) << (BUCKET_BITS * 2) | (g >> shift) << BUCKET_BITS | (b >> shift)

    const existing = buckets.get(key)
    if (existing) {
      existing.r += r
      existing.g += g
      existing.b += b
      existing.weight += 1
    } else {
      buckets.set(key, { r, g, b, weight: 1 })
    }
  }

  // Average within each bucket so the sample position reflects the true
  // mean color of that region, not just the bucket center.
  const out: ColorSample[] = []
  for (const s of buckets.values()) {
    out.push({ r: s.r / s.weight, g: s.g / s.weight, b: s.b / s.weight, weight: s.weight })
  }
  return out
}

function widestChannel(samples: ColorSample[]): { channel: 'r' | 'g' | 'b'; range: number } {
  let minR = Infinity, maxR = -Infinity
  let minG = Infinity, maxG = -Infinity
  let minB = Infinity, maxB = -Infinity
  for (const s of samples) {
    if (s.r < minR) minR = s.r
    if (s.r > maxR) maxR = s.r
    if (s.g < minG) minG = s.g
    if (s.g > maxG) maxG = s.g
    if (s.b < minB) minB = s.b
    if (s.b > maxB) maxB = s.b
  }
  const rangeR = maxR - minR
  const rangeG = maxG - minG
  const rangeB = maxB - minB
  if (rangeR >= rangeG && rangeR >= rangeB) return { channel: 'r', range: rangeR }
  if (rangeG >= rangeB) return { channel: 'g', range: rangeG }
  return { channel: 'b', range: rangeB }
}

function averageColor(samples: ColorSample[]): RGB & { area: number } {
  let r = 0, g = 0, b = 0, weight = 0
  for (const s of samples) {
    r += s.r * s.weight
    g += s.g * s.weight
    b += s.b * s.weight
    weight += s.weight
  }
  if (weight === 0) return { r: 0, g: 0, b: 0, area: 0 }
  return { r: Math.round(r / weight), g: Math.round(g / weight), b: Math.round(b / weight), area: weight }
}

/** Assigns short letter codes: A, B, C... then AA, AB... once >26 colors used (fallback for >~20). */
export function assignCodes(colors: RGB[]): PaletteColor[] {
  return colors.map((c, i) => ({ ...c, code: codeForIndex(i) }))
}

function codeForIndex(index: number): string {
  // Base-26 letter code: 0->A, 25->Z, 26->AA, 27->AB, etc.
  let n = index
  let code = ''
  do {
    code = String.fromCharCode(65 + (n % 26)) + code
    n = Math.floor(n / 26) - 1
  } while (n >= 0)
  return code
}
