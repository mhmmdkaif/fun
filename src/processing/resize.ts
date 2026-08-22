// Resizes ImageData down to a target grid resolution using area-averaging
// (box filter), rather than naive nearest-neighbor sampling. This avoids
// picking up a single noisy pixel (e.g. an anti-aliased edge pixel) to
// represent an entire cell.
//
// Pure function: takes ImageData in, returns a flat RGBA Uint8ClampedArray
// out, at targetWidth x targetHeight. No DOM/Canvas calls here so this is
// unit-testable without a browser.

export interface RGBAImage {
  width: number
  height: number
  data: Uint8ClampedArray // RGBA, length = width*height*4
}

export function areaAverageResize(
  src: RGBAImage,
  targetWidth: number,
  targetHeight: number
): RGBAImage {
  if (targetWidth <= 0 || targetHeight <= 0) {
    throw new Error('Target dimensions must be positive')
  }

  const out = new Uint8ClampedArray(targetWidth * targetHeight * 4)
  const scaleX = src.width / targetWidth
  const scaleY = src.height / targetHeight

  for (let ty = 0; ty < targetHeight; ty++) {
    const srcYStart = Math.floor(ty * scaleY)
    const srcYEnd = Math.max(srcYStart + 1, Math.floor((ty + 1) * scaleY))

    for (let tx = 0; tx < targetWidth; tx++) {
      const srcXStart = Math.floor(tx * scaleX)
      const srcXEnd = Math.max(srcXStart + 1, Math.floor((tx + 1) * scaleX))

      let rSum = 0
      let gSum = 0
      let bSum = 0
      let aSum = 0
      let count = 0

      for (let sy = srcYStart; sy < Math.min(srcYEnd, src.height); sy++) {
        for (let sx = srcXStart; sx < Math.min(srcXEnd, src.width); sx++) {
          const idx = (sy * src.width + sx) * 4
          rSum += src.data[idx]
          gSum += src.data[idx + 1]
          bSum += src.data[idx + 2]
          aSum += src.data[idx + 3]
          count++
        }
      }

      const outIdx = (ty * targetWidth + tx) * 4
      if (count === 0) {
        // Degenerate case (shouldn't normally happen); fall back to nearest.
        const sx = Math.min(src.width - 1, Math.floor(tx * scaleX))
        const sy = Math.min(src.height - 1, Math.floor(ty * scaleY))
        const idx = (sy * src.width + sx) * 4
        out[outIdx] = src.data[idx]
        out[outIdx + 1] = src.data[idx + 1]
        out[outIdx + 2] = src.data[idx + 2]
        out[outIdx + 3] = src.data[idx + 3]
      } else {
        out[outIdx] = Math.round(rSum / count)
        out[outIdx + 1] = Math.round(gSum / count)
        out[outIdx + 2] = Math.round(bSum / count)
        out[outIdx + 3] = Math.round(aSum / count)
      }
    }
  }

  return { width: targetWidth, height: targetHeight, data: out }
}
