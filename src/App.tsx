import { useState } from 'react'
import { LandingPage } from './pages/LandingPage'
import { UploadPage } from './pages/UploadPage'
import { WorkspacePage } from './pages/WorkspacePage'
import type { RGBAImage } from './processing/resize'

type Page = 'landing' | 'upload' | 'workspace'

export default function App() {
  const [page, setPage] = useState<Page>('landing')
  const [image, setImage] = useState<RGBAImage | null>(null)
  const [fileName, setFileName] = useState('pixelpaint')

  if (page === 'workspace' && image) {
    return (
      <WorkspacePage
        source={image}
        fileName={fileName}
        onBack={() => {
          setImage(null)
          setPage('upload')
        }}
      />
    )
  }

  if (page === 'upload') {
    return (
      <UploadPage
        onImageReady={(img, name) => {
          setImage(img)
          setFileName(name)
          setPage('workspace')
        }}
        onBack={() => setPage('landing')}
      />
    )
  }

  return <LandingPage onStart={() => setPage('upload')} />
}
