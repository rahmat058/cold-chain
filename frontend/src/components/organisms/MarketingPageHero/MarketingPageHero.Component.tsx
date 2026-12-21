import { Icon } from '@/components/atoms'
import type { MarketingPageHeroProps } from './MarketingPageHero.Types'

export function MarketingPageHero({ eyebrow, title, description, meta, icon = 'snowflake' }: MarketingPageHeroProps) {
  return (
    <section className="relative overflow-clip bg-hero pt-28 pb-14 sm:pt-32 sm:pb-16">
      <div className="landing-container">
        <span className="landing-rise inline-flex items-center rounded-full bg-brand-100 px-4 py-1.5 text-xs font-semibold text-brand-700 sm:text-sm">
          {eyebrow}
        </span>
        <h1
          className="landing-rise landing-headline mt-5 max-w-4xl min-w-0 text-4xl font-extrabold tracking-tight text-balance wrap-break-word text-text-heading sm:text-5xl lg:text-[46px]"
          data-step="1">
          {title}
        </h1>
        <p
          className="landing-rise mt-4 max-w-[60ch] text-base leading-relaxed text-pretty text-text-secondary sm:text-[17px]"
          data-step="2">
          {description}
        </p>
        {meta ? (
          <p
            className="landing-rise mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3.5 py-1.5 text-xs font-medium text-text-secondary backdrop-blur-sm"
            data-step="2">
            <Icon name={icon} size={14} strokeWidth={2} className="text-brand-600" />
            {meta}
          </p>
        ) : null}
      </div>
    </section>
  )
}
