import { useCallback, useRef, useState } from 'react'
import { Button } from '../ui/Button'
import { decodeImageFile, decodeImageFromUrl, UnsupportedFileError } from '../processing/loadImage'
import type { RGBAImage } from '../processing/resize'

interface UploadPageProps {
  onImageReady: (image: RGBAImage, name: string) => void
  onBack: () => void
}

const SAMPLES = [
  { name: 'Shield badge', url: '/samples/shield-badge.svg' },
  { name: 'Robot mascot', url: '/samples/robot-mascot.svg' },
  { name: 'Star badge', url: '/samples/star-badge.svg' },
]

export function UploadPage({ onImageReady, onBack }: UploadPageProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(
    async (file: File) => {
      setError(null)
      setIsLoading(true)
      try {
        const image = await decodeImageFile(file)
        onImageReady(image, file.name.replace(/\.[^.]+$/, ''))
      } catch (e) {
        if (e instanceof UnsupportedFileError) {
          setError(e.message)
        } else {
          setError('Something went wrong reading that file. Please try a different image.')
        }
      } finally {
        setIsLoading(false)
      }
    },
    [onImageReady]
  )

  const handleSample = useCallback(
    async (sample: { name: string; url: string }) => {
      setError(null)
      setIsLoading(true)
      try {
        const image = await decodeImageFromUrl(sample.url)
        onImageReady(image, sample.name)
      } catch {
        setError('Could not load that sample. Please try uploading your own image.')
      } finally {
        setIsLoading(false)
      }
    },
    [onImageReady]
  )

  return (
    <div className="dither-bg min-h-screen text-paper">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-10">
          <div className="font-display text-sm">PIXEL▮PAINT</div>
          <Button variant="secondary" onClick={onBack}>
            ← Back
          </Button>
        </div>

        <h1 className="font-display text-lg mb-3">Upload your image</h1>
        <p className="font-body text-xl text-paper/80 mb-8">
          Works best with flat-color logos, mascots, and cartoon characters — not photos.
        </p>

        <div
          className={`pixel-panel p-10 text-center mb-6 transition-colors ${
            isDragging ? 'bg-yellow/40' : ''
          }`}
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setIsDragging(false)
            const file = e.dataTransfer.files?.[0]
            if (file) handleFile(file)
          }}
        >
          <p className="font-body text-2xl mb-4">
            {isLoading ? 'Reading your image…' : 'Drag & drop an image here'}
          </p>
          <p className="font-body text-lg text-ink/60 mb-6">or</p>
          <Button variant="accent" onClick={() => inputRef.current?.click()} disabled={isLoading}>
            Choose a File
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleFile(file)
              e.target.value = ''
            }}
          />
          <p className="font-data text-xs text-ink/50 mt-6">JPG · PNG · WEBP</p>
        </div>

        {error && (
          <div className="pixel-panel p-4 mb-6 border-coral bg-coral/10 font-body text-xl text-coral">
            {error}
          </div>
        )}

        <div className="mb-4 font-display text-[11px] text-paper/70">OR TRY A SAMPLE</div>
        <div className="grid grid-cols-3 gap-4">
          {SAMPLES.map((s) => (
            <button
              key={s.url}
              onClick={() => handleSample(s)}
              disabled={isLoading}
              className="pixel-panel p-2 hover:-translate-y-0.5 transition-transform disabled:opacity-50"
            >
              <img src={s.url} alt={s.name} className="w-full aspect-square object-contain mb-2" />
              <div className="font-data text-xs text-ink/70">{s.name}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
