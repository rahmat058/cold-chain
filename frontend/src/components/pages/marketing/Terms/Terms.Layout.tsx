import Link from 'next/link'
import { Icon, LinkButton } from '@/components/atoms'
import { Reveal, RevealItem } from '@/components/molecules'
import { MarketingPageHero } from '@/components/organisms'
import { MarketingLayout } from '@/components/templates'
import type { TermsSection, TermsSummaryItem } from './Terms.Types'

const termsSummary: readonly TermsSummaryItem[] = [
  {
    id: 'demo',
    value: 'Prototype demo',
    label: 'Built for evaluation, not production freight',
    icon: 'info',
  },
  {
    id: 'planner',
    value: 'Deterministic planning',
    label: 'Local heuristic-v1 rescue recommendations',
    icon: 'route',
  },
  {
    id: 'dispatch',
    value: 'No real dispatch',
    label: 'Approval records prototype state only',
    icon: 'truck',
  },
]

const termsSections: readonly TermsSection[] = [
  {
    id: 'agreement-and-scope',
    title: 'Agreement and demo scope',
    icon: 'info',
    paragraphs: [
      'By using the ColdChain Pro marketing site or operations console, you accept these terms for this prototype.',
      'ColdChain Pro is a working prototype built for evaluation of cold-chain capacity allocation and emergency rescue coordination. It is not a production freight, dispatch or logistics service.',
    ],
  },
  {
    id: 'trucks-and-capacity',
    title: 'Trucks and capacity',
    icon: 'truck',
    paragraphs: [
      'Dispatchers provide truck data, status, routes, locations and supported temperature zones. Truck capacity and availability are computed from active allocation rows inside PostgreSQL transactions and are never taken from client-supplied totals.',
    ],
    bullets: [
      'Total capacity is a positive whole number of pallet slots.',
      'Capacity cannot be reduced below currently allocated pallets.',
      'A truck with an unresolved cooling failure is set to out of service and is never a rescue candidate.',
    ],
  },
  {
    id: 'bookings-and-idempotency',
    title: 'Bookings and idempotency',
    icon: 'box',
    paragraphs: [
      'Bookings require an Idempotency-Key. Repeating the same key with the same normalized payload replays the stored result; reusing the key with a different payload returns a conflict.',
      'Allocation is all-or-nothing and deterministic. If eligible temperature-compatible capacity is insufficient, the whole booking is rejected and no partial allocation is returned.',
    ],
    bullets: [
      'Active allocated pallets never exceed truck capacity.',
      'Concurrent requests cannot oversell the last available slots.',
      'Cancelling a booking releases its active allocations according to the API workflow.',
    ],
  },
  {
    id: 'emergencies-and-rescue',
    title: 'Emergencies and rescue plans',
    icon: 'alert-triangle',
    paragraphs: [
      'Emergencies such as cooling failures and temperature breaches capture the affected cargo. A cooling failure applies the documented truck-status policy and prevents that truck from being used as a rescue candidate.',
      'Rescue plans are produced by the local deterministic heuristic-v1 planner, not a trained AI model. Eligibility filters and scoring use the data available at planning time, and missing location or ETA data is scored neutrally with the limitation exposed.',
      'Plans are recommendations only. A dispatcher must approve a pending plan, incomplete plans cannot be approved as complete, and approval records the prototype dispatch state with no real external dispatch side effect.',
    ],
  },
  {
    id: 'audit-and-acceptable-use',
    title: 'Audit trail and acceptable use',
    icon: 'shield',
    paragraphs: [
      'Significant actions are appended to the audit log with the actor label, action, entity reference, structured metadata and timestamp. The prototype must not be used to store secrets or unnecessary personal data.',
      'Do not attempt to bypass validation, transactions, capacity invariants or lifecycle rules, and do not enter real personal, financial or sensitive cargo data.',
    ],
  },
  {
    id: 'disclaimers',
    title: 'Disclaimers',
    icon: 'shield-plus',
    paragraphs: [
      'The prototype is provided as-is for evaluation, without warranties or service-level commitments. It does not move real cargo, dispatch real vehicles, process payments or connect to live IoT, ERP or GPS systems.',
      'Capacity, eligibility and planner results depend on the accuracy of the data entered by dispatchers and on the documented prototype policies.',
    ],
  },
  {
    id: 'changes-and-contact',
    title: 'Changes and contact',
    icon: 'reports',
    paragraphs: [
      'These terms may change as the prototype evolves. The latest version is published on this page, and the privacy policy explains how prototype data is handled.',
    ],
    links: [
      { label: 'Contact us', href: '/contact' },
      { label: 'Privacy policy', href: '/privacy' },
    ],
  },
]

export function Terms() {
  return (
    <MarketingLayout>
      <MarketingPageHero
        eyebrow="Legal"
        title="Terms of service"
        description="The prototype scope, allocation rules and limitations for using ColdChain Pro."
        meta="Last updated December 20, 2026"
      />

      <section className="bg-surface py-16 sm:py-24">
        <div className="landing-container grid gap-8 lg:grid-cols-12">
          <aside className="min-w-0 lg:col-span-4">
            <div className="lg:sticky lg:top-28 lg:space-y-4">
              <nav aria-label="On this page" className="rounded-2xl border border-border bg-surface p-5">
                <p className="text-xs font-semibold tracking-wide text-text-muted uppercase">On this page</p>
                <ul className="mt-3 space-y-2">
                  {termsSections.map((section) => (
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
                <p className="text-sm font-extrabold text-text-heading">Need the operations desk?</p>
                <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                  Open the routed console channels for bookings and emergencies.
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
              {termsSummary.map((item) => (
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

            {termsSections.map((section) => (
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
