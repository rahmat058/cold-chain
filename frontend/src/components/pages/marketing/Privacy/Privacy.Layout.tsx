import Link from 'next/link'
import { Icon, LinkButton } from '@/components/atoms'
import { Reveal, RevealItem } from '@/components/molecules'
import { MarketingPageHero } from '@/components/organisms'
import { MarketingLayout } from '@/components/templates'
import type { PrivacySection, PrivacySummaryItem } from './Privacy.Types'

const privacySummary: readonly PrivacySummaryItem[] = [
  {
    id: 'accounts',
    value: 'No accounts',
    label: 'No signup, login or user profiles',
    icon: 'shield',
  },
  {
    id: 'capacity',
    value: 'Server-derived capacity',
    label: 'Remaining pallets come from active allocations',
    icon: 'layers',
  },
  {
    id: 'audit',
    value: 'Append-only audit',
    label: 'Significant actions stay traceable',
    icon: 'clipboard',
  },
]

const privacySections: readonly PrivacySection[] = [
  {
    id: 'overview',
    title: 'Overview',
    icon: 'info',
    paragraphs: [
      'This privacy policy explains how ColdChain Pro handles information across the marketing site and the operations console.',
      'ColdChain Pro is an interview-assignment prototype built to demonstrate B2B cold-chain capacity allocation and emergency rescue coordination. It is not a production logistics service.',
    ],
  },
  {
    id: 'data-we-collect',
    title: 'What we collect',
    icon: 'clipboard',
    paragraphs: [
      'The prototype processes operational records entered by dispatchers or loaded by the deterministic demo seed. A dispatcher label can be attached to audit events for attribution, but there is no signup, login, account profile or user management.',
    ],
    bullets: [
      'Truck details: truck number, status, temperature zones, capacity, route and location.',
      'Booking details: shipment reference, pallet count, required temperature range, route and delivery window.',
      'Emergency and rescue details: incident type, severity, observed temperature, affected cargo and proposed transfers.',
      'Audit details: actor label, action, entity reference, structured metadata and timestamp.',
    ],
  },
  {
    id: 'how-we-use-data',
    title: 'How we use data',
    icon: 'layers',
    paragraphs: [
      'Operational records are used to calculate remaining capacity from active allocation rows, enforce all-or-nothing booking allocation, evaluate temperature-compatible rescue trucks with the local deterministic planner, power dashboard metrics and maintain an append-only audit trail.',
      'Data is not sold or used for advertising.',
    ],
  },
  {
    id: 'cookies-and-integrations',
    title: 'Cookies, tracking and third parties',
    icon: 'shield',
    paragraphs: [
      'The marketing site does not use analytics, advertising cookies or cross-site trackers. The operations console stores a small functional cookie for sidebar state in the browser.',
    ],
    bullets: [
      'No marketing cookies, analytics or advertising trackers.',
      'No external ERP, IoT, live GPS or traffic routing, payments, notifications, cloud storage, message brokers or paid AI APIs.',
      'No WebSocket or server-sent events: capacity, emergency and rescue data refreshes through API queries after changes.',
      'The Watch Demo video is loaded from the privacy-enhanced YouTube embed only after a visitor opens the demo modal; the player is not preloaded with the marketing page.',
    ],
  },
  {
    id: 'audit-and-retention',
    title: 'Audit trail and retention',
    icon: 'clock',
    paragraphs: [
      'Audit events are append-only through application code and record the actor label, action, entity, metadata and timestamp. Secrets and unnecessary personal data must never be stored in audit metadata.',
      'Demo records are stored in the local PostgreSQL database and can be reset by re-running the deterministic seed.',
    ],
  },
  {
    id: 'security-and-limits',
    title: 'Security and prototype limits',
    icon: 'shield-plus',
    paragraphs: [
      'The backend validates external input with Zod, enforces capacity and temperature rules in PostgreSQL transactions and returns safe error envelopes without stack traces, SQL or raw database errors.',
      'The prototype has no authentication, authorization or role-based access control, so the UI is not a security boundary and the console should not be used for real personal or sensitive data.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    icon: 'reports',
    paragraphs: [
      'Questions about this policy or how the prototype handles data can be routed through the contact page. The terms of service describe the limits of the prototype.',
    ],
    links: [
      { label: 'Contact us', href: '/contact' },
      { label: 'Terms of service', href: '/terms' },
    ],
  },
]

export function Privacy() {
  return (
    <MarketingLayout>
      <MarketingPageHero
        eyebrow="Legal"
        title="Privacy policy"
        description="How ColdChain Pro handles fleet, booking, emergency and audit data in this prototype."
        meta="Last updated December 20, 2026"
      />

      <section className="bg-surface py-16 sm:py-24">
        <div className="landing-container grid gap-8 lg:grid-cols-12">
          <aside className="min-w-0 lg:col-span-4">
            <div className="lg:sticky lg:top-28 lg:space-y-4">
              <nav aria-label="On this page" className="rounded-2xl border border-border bg-surface p-5">
                <p className="text-xs font-semibold tracking-wide text-text-muted uppercase">On this page</p>
                <ul className="mt-3 space-y-2">
                  {privacySections.map((section) => (
                    <li key={section.id}>
                      <Link
                        href={`#${section.id}`}
                        className="landing-link inline-flex min-h-9 items-center text-sm font-medium text-text-secondary transition-colors duration-200 hover:text-brand-600 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
                        {section.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="rounded-2xl border border-border bg-hero p-5">
                <p className="text-sm font-extrabold text-text-heading">Questions about privacy?</p>
                <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                  Use the contact routes for the operations console.
                </p>
                <LinkButton
                  href="/contact"
                  variant="secondary"
                  size="sm"
                  className="landing-secondary mt-4 rounded-full">
                  Contact
                </LinkButton>
              </div>
            </div>
          </aside>

          <div className="min-w-0 space-y-6 lg:col-span-8">
            <Reveal as="ul" className="grid grid-cols-1 gap-4 sm:grid-cols-3" stagger={0.07}>
              {privacySummary.map((item) => (
                <RevealItem
                  key={item.id}
                  as="li"
                  className="rounded-2xl border border-border bg-surface p-4 shadow-card">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-brand-100 bg-brand-50 shadow-tile-brand">
                    <Icon name={item.icon} size={20} strokeWidth={2} className="text-brand-600" />
                  </div>
                  <p className="text-sm font-extrabold text-text-heading">{item.value}</p>
                  <p className="mt-1 text-xs leading-relaxed text-text-secondary">{item.label}</p>
                </RevealItem>
              ))}
            </Reveal>

            {privacySections.map((section) => (
              <Reveal
                key={section.id}
                as="section"
                id={section.id}
                aria-labelledby={`${section.id}-title`}
                className="scroll-mt-28 rounded-2xl border border-border bg-surface p-6 sm:p-8">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600">
                    <Icon name={section.icon} size={18} strokeWidth={2} />
                  </span>
                  <h2
                    id={`${section.id}-title`}
                    className="min-w-0 text-xl font-extrabold tracking-tight text-balance text-text-heading sm:text-2xl">
                    {section.title}
                  </h2>
                </div>

                <div className="mt-4 space-y-3 text-base leading-relaxed text-text-secondary">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>

                {section.bullets ? (
                  <ul className="mt-5 space-y-3 border-t border-border pt-5">
                    {section.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-2.5 text-base leading-relaxed text-text-secondary">
                        <Icon
                          name="circle-check"
                          size={18}
                          strokeWidth={2}
                          className="mt-0.5 shrink-0 text-brand-600"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {section.links ? (
                  <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-5">
                    {section.links.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="landing-link inline-flex min-h-9 items-center text-sm font-semibold text-brand-600 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
                        {link.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </MarketingLayout>
  )
}
