import { MarketingLayout } from '@/components/templates'
import { LandingFeatures } from './Parts/LandingFeatures.Component'
import { LandingHero } from './Parts/LandingHero.Component'
import { LandingHighlights } from './Parts/LandingHighlights.Component'
import { LandingIndustries } from './Parts/LandingIndustries.Component'
import { LandingLeaders } from './Parts/LandingLeaders.Component'
import { LandingVisibility } from './Parts/LandingVisibility.Component'

export function Landing() {
  return (
    <MarketingLayout isLanding>
      <LandingHero />
      <LandingHighlights />
      <LandingFeatures />
      <LandingVisibility />
      <LandingIndustries />
      <LandingLeaders />
    </MarketingLayout>
  )
}
