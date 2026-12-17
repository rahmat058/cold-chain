import { LandingFeatures } from './Parts/LandingFeatures.Component'
import { LandingFooter } from './Parts/LandingFooter.Component'
import { LandingHero } from './Parts/LandingHero.Component'
import { LandingIndustries } from './Parts/LandingIndustries.Component'
import { LandingNav } from './Parts/LandingNav.Component'

export function Landing() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-surface font-body text-text-secondary antialiased">
      <LandingNav />
      <main>
        <LandingHero />
        <LandingFeatures />
        <LandingIndustries />
      </main>
      <LandingFooter />
    </div>
  )
}
