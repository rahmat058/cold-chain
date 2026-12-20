import { LandingFeatures } from './Parts/LandingFeatures.Component'
import { LandingFooter } from './Parts/LandingFooter.Component'
import { LandingHero } from './Parts/LandingHero.Component'
import { LandingHighlights } from './Parts/LandingHighlights.Component'
import { LandingIndustries } from './Parts/LandingIndustries.Component'
import { LandingLeaders } from './Parts/LandingLeaders.Component'
import { LandingMotion } from './Parts/LandingMotion.Component'
import { LandingNav } from './Parts/LandingNav.Component'
import { LandingVisibility } from './Parts/LandingVisibility.Component'

export function Landing() {
  return (
    <LandingMotion>
      <div className="landing-top-surface min-h-screen overflow-x-clip font-sans text-base text-text-primary antialiased">
        <LandingNav />
        <main id="main">
          <LandingHero />
          <LandingHighlights />
          <LandingFeatures />
          <LandingVisibility />
          <LandingIndustries />
          <LandingLeaders />
        </main>
        <LandingFooter />
      </div>
    </LandingMotion>
  )
}
