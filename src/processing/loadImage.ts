import type { RGBAImage } from './resize'

export const SUPPORTED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

export class UnsupportedFileError extends Error {
  constructor(fileType: string) {
    super(
      `"${fileType || 'unknown'}" isn't a supported image type. Please upload a JPG, PNG, or WEBP file.`
    )
    this.name = 'UnsupportedFileError'
  }
}

/** Validates the file type up front so callers can give a clear error message with no silent failures. */
export function assertSupportedFile(file: File): void {
  if (!SUPPORTED_MIME_TYPES.includes(file.type)) {
    throw new UnsupportedFileError(file.type)
  }
}

/** Decodes a File into RGBA ImageData via an offscreen canvas. */
export async function decodeImageFile(file: File): Promise<RGBAImage> {
  assertSupportedFile(file)

  const url = URL.createObjectURL(file)
  try {
    const img = await loadHtmlImage(url)
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Could not create a 2D canvas context in this browser.')
    ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    return { width: imageData.width, height: imageData.height, data: imageData.data }
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Decodes an image directly from a URL (e.g. a bundled sample), bypassing File validation. */
export async function decodeImageFromUrl(url: string): Promise<RGBAImage> {
  const img = await loadHtmlImage(url)
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not create a 2D canvas context in this browser.')
  ctx.drawImage(img, 0, 0)
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
  return { width: imageData.width, height: imageData.height, data: imageData.data }
}

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('This image could not be read. It may be corrupted.'))
    img.src = url
  })
}
