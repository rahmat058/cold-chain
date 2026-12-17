import { LandingFeatures } from './Parts/LandingFeatures.Component'
import { LandingFooter } from './Parts/LandingFooter.Component'
import { LandingHero } from './Parts/LandingHero.Component'
import { LandingIndustries } from './Parts/LandingIndustries.Component'
import { LandingNav } from './Parts/LandingNav.Component'
import { LandingVisibility } from './Parts/LandingVisibility.Component'

export function Landing() {
  return (
    <div className="min-h-screen bg-surface">
      <LandingNav />
      <main>
        <LandingHero />
        <LandingFeatures />
        <LandingVisibility />
        <LandingIndustries />
      </main>
      <LandingFooter />
    </div>
  )
}
