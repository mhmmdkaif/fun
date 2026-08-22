import type { RGBAImage } from './resize'
import type { Adjustments } from './types'

// Applies brightness/contrast/saturation to an RGBA buffer in place-safe
// fashion (returns a new buffer). Ranges are -100..100, 0 = no change.
// This runs BEFORE palette detection so that adjustments influence which
// colors get auto-detected, not just a final filter over the result.

export function applyAdjustments(img: RGBAImage, adj: Adjustments): RGBAImage {
  const { brightness, contrast, saturation } = adj
  if (brightness === 0 && contrast === 0 && saturation === 0) {
    return { width: img.width, height: img.height, data: img.data.slice() }
  }

  const out = new Uint8ClampedArray(img.data.length)

  // Contrast factor per the standard formula.
  const c = clamp(contrast, -100, 100)
  const contrastFactor = (259 * (c + 255)) / (255 * (259 - c))
  const b = clamp(brightness, -100, 100) * 2.55 // map -100..100 -> -255..255
  const satFactor = 1 + clamp(saturation, -100, 100) / 100

  for (let i = 0; i < img.data.length; i += 4) {
    let r = img.data[i]
    let g = img.data[i + 1]
    let b_ = img.data[i + 2]
    const a = img.data[i + 3]

    // Brightness
    r += b
    g += b
    b_ += b

    // Contrast
    r = contrastFactor * (r - 128) + 128
    g = contrastFactor * (g - 128) + 128
    b_ = contrastFactor * (b_ - 128) + 128

    // Saturation via luminance mix
    const gray = 0.299 * r + 0.587 * g + 0.114 * b_
    r = gray + (r - gray) * satFactor
    g = gray + (g - gray) * satFactor
    b_ = gray + (b_ - gray) * satFactor

    out[i] = r
    out[i + 1] = g
    out[i + 2] = b_
    out[i + 3] = a
  }

  return { width: img.width, height: img.height, data: out }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}
