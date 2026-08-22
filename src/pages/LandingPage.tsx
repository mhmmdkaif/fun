import { Button } from '../ui/Button'

export function LandingPage({ onStart }: { onStart: () => void }) {
  return (
    <div className="dither-bg min-h-screen text-paper">
      <div className="max-w-5xl mx-auto px-6 py-16">
        <header className="flex items-center justify-between mb-16">
          <div className="font-display text-sm tracking-wide">PIXEL▮PAINT</div>
          <Button variant="accent" onClick={onStart}>
            Start Creating
          </Button>
        </header>

        <section className="text-center mb-16">
          <h1 className="font-display text-2xl md:text-4xl leading-relaxed mb-6">
            TURN YOUR LOGO
            <br />
            INTO A PAINT-BY-NUMBERS
          </h1>
          <p className="font-body text-2xl max-w-2xl mx-auto mb-8 text-paper/80">
            Upload a flat-color cartoon, mascot, or logo. Get back a numbered pixel grid you can
            recolor, refine, and print — right in your browser.
          </p>
          <Button variant="accent" className="text-sm px-8 py-4" onClick={onStart}>
            Upload an Image →
          </Button>
        </section>

        <section className="pixel-panel p-6 mb-16">
          <div className="font-display text-[10px] mb-4 text-ink/70">HOW IT WORKS</div>
          <div className="grid md:grid-cols-4 gap-6 font-body text-xl">
            <Step n="1" title="Upload" body="Drop in a flat-color logo, mascot, or character." />
            <Step n="2" title="Auto-Pixelate" body="We detect the palette and build a numbered grid." />
            <Step n="3" title="Click & Recolor" body="Flood-fill click any region and swap its color live." />
            <Step n="4" title="Export" body="Download a printable PDF, PNG, or SVG template." />
          </div>
        </section>

        <section className="grid md:grid-cols-3 gap-6 mb-16">
          <FeatureCard title="100% Free" body="No account, no paywall, no watermark. Ever." />
          <FeatureCard title="Fully Private" body="Everything runs in your browser. Nothing is uploaded to a server." />
          <FeatureCard title="Open Source" body="The whole engine is free to read, fork, and improve." />
        </section>

        <footer className="text-center font-body text-lg text-paper/60 pb-8">
          Built for flat-color art — logos, mascots, and cartoon characters. Photos aren't
          supported yet.
        </footer>
      </div>
    </div>
  )
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div>
      <div className="font-display text-[10px] text-coral mb-2">{n}</div>
      <div className="font-display text-[11px] mb-2">{title}</div>
      <div className="text-ink/70">{body}</div>
    </div>
  )
}

function FeatureCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="pixel-panel-dark p-5">
      <div className="font-display text-[11px] mb-2 text-yellow">{title}</div>
      <div className="font-body text-xl text-paper/80">{body}</div>
    </div>
  )
}
