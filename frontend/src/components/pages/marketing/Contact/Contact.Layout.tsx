import Link from 'next/link'
import { Icon, LinkButton } from '@/components/atoms'
import { Reveal, RevealItem } from '@/components/molecules'
import { MarketingPageHero } from '@/components/organisms'
import { MarketingLayout } from '@/components/templates'
import type { ContactChannel, ContactFaqItem } from './Contact.Types'

const contactChannels: readonly ContactChannel[] = [
  {
    id: 'operations',
    title: 'Operations overview',
    description: 'Inspect fleet status, active bookings, emergencies and pending rescue plans from one overview.',
    detail: 'Have ready: truck number or shipment reference.',
    href: '/dashboard',
    icon: 'layout-dashboard',
  },
  {
    id: 'bookings',
    title: 'Slot bookings',
    description: 'Book temperature-controlled pallet slots or cancel an existing booking.',
    detail: 'Have ready: shipment reference, pallet count and required temperature range.',
    href: '/bookings',
    icon: 'box',
  },
  {
    id: 'emergencies',
    title: 'Report an emergency',
    description: 'Record a cooling failure or temperature breach and review the affected cargo.',
    detail: 'Have ready: truck number, emergency type, severity and observed temperature.',
    href: '/emergencies',
    icon: 'alert-triangle',
  },
  {
    id: 'rescue',
    title: 'Rescue operations',
    description: 'Review candidate rescue trucks, scores and limitations, then approve or reject a pending plan.',
    detail: 'Have ready: emergency reference and the rescue plan under review.',
    href: '/rescue-plans',
    icon: 'shield-plus',
  },
]

const contactFaq: readonly ContactFaqItem[] = [
  {
    id: 'account',
    question: 'Do I need an account?',
    answer:
      'No. Authentication is out of scope for this prototype, so there is no signup or login. A dispatcher label can be entered only for audit attribution.',
  },
  {
    id: 'booking',
    question: 'How do I know a booking succeeded?',
    answer:
      'The booking screen shows confirmed pallet allocations or a plain-language conflict from the API. Allocations are all-or-nothing, and retried requests with the same idempotency key do not double-book.',
  },
  {
    id: 'cooling-failure',
    question: 'What happens during a cooling failure?',
    answer:
      'Reporting the emergency marks the truck out of service, identifies the affected cargo and lets you generate a deterministic rescue plan for dispatcher approval.',
  },
  {
    id: 'incomplete-plan',
    question: 'Why might a rescue plan be incomplete?',
    answer:
      'The planner only proposes temperature-compatible trucks with enough remaining capacity and a compatible route. When coverage falls short, the plan is marked incomplete and cannot be approved as complete.',
  },
  {
    id: 'live-data',
    question: 'Is capacity updated live?',
    answer:
      'Capacity, emergency and rescue state is derived by the server and refreshed through API queries after changes. This prototype does not use WebSocket or server-sent event push.',
  },
]

export function Contact() {
  return (
    <MarketingLayout>
      <MarketingPageHero
        eyebrow="Support"
        title="Contact ColdChain Pro"
        description="Route your request to the right operations workspace. Each channel opens the relevant console screen in this prototype."
        meta="Prototype support"
        icon="info"
      />

      <section className="bg-surface py-16 sm:py-24">
        <div className="landing-container">
          <Reveal className="max-w-2xl" stagger={0.06}>
            <RevealItem>
              <h2 className="min-w-0 text-3xl font-extrabold tracking-tight text-balance break-words text-text-heading sm:text-4xl">
                Where to go
              </h2>
            </RevealItem>
            <RevealItem>
              <p className="mt-3 text-base leading-relaxed text-pretty text-text-secondary sm:text-lg">
                Choose the workspace that matches your task. Each card links directly to the live operations console.
              </p>
            </RevealItem>
          </Reveal>

          <Reveal as="ul" className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2" stagger={0.07}>
            {contactChannels.map((channel) => (
              <RevealItem key={channel.id} as="li" className="min-w-0">
                <Link
                  href={channel.href}
                  className="group flex h-full min-w-0 items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-5 transition-[translate,box-shadow] duration-300 ease-out will-change-[translate,box-shadow] hover:-translate-y-1 hover:shadow-xl hover:shadow-navy-950/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 active:translate-y-px motion-reduce:transform-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0 sm:p-6">
                  <div className="min-w-0">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600 shadow-tile-brand">
                      <Icon name={channel.icon} size={22} strokeWidth={2} />
                    </span>
                    <h3 className="mt-4 min-w-0 text-lg font-extrabold tracking-tight text-balance break-words text-text-heading sm:text-xl">
                      {channel.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-text-secondary sm:text-base">
                      {channel.description}
                    </p>
                    <p className="mt-3 text-xs leading-relaxed font-medium text-brand-600">{channel.detail}</p>
                  </div>
                  <span
                    aria-hidden="true"
                    className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-brand-600 transition-colors duration-300 group-hover:border-brand-600 group-hover:bg-brand-600 group-hover:text-text-on-brand motion-reduce:transition-none">
                    <Icon name="arrow-right" size={16} strokeWidth={2} />
                  </span>
                </Link>
              </RevealItem>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="bg-hero py-16 sm:py-20">
        <div className="landing-container grid gap-8 lg:grid-cols-12">
          <Reveal className="min-w-0 lg:col-span-5" stagger={0.06}>
            <RevealItem>
              <span className="inline-flex rounded-full bg-brand-50 px-4 py-1.5 text-xs font-semibold text-brand-700">
                Prototype support
              </span>
            </RevealItem>
            <RevealItem>
              <h2 className="mt-4 min-w-0 text-3xl font-extrabold tracking-tight text-balance break-words text-text-heading sm:text-4xl">
                Before you reach out
              </h2>
            </RevealItem>
            <RevealItem>
              <p className="mt-3 text-base leading-relaxed text-pretty text-text-secondary sm:text-lg">
                ColdChain Pro is a self-contained prototype. There is no monitored email inbox, live chat, ticketing
                system or notification integration in this build, so requests are handled through the operations console
                screens linked above. Do not enter real personal, financial or sensitive cargo data.
              </p>
            </RevealItem>
            <RevealItem>
              <LinkButton href="/dashboard" size="lg" className="landing-cta mt-6 rounded-full">
                Open operations console
                <Icon name="arrow-right" size={16} strokeWidth={2} />
              </LinkButton>
            </RevealItem>
          </Reveal>

          <Reveal as="ul" className="min-w-0 space-y-4 lg:col-span-7" stagger={0.06}>
            {contactFaq.map((item) => (
              <RevealItem key={item.id} as="li" className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
                <h3 className="min-w-0 text-base font-extrabold tracking-tight text-balance break-words text-text-heading sm:text-lg">
                  {item.question}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-text-secondary sm:text-base">{item.answer}</p>
              </RevealItem>
            ))}
          </Reveal>
        </div>
      </section>
    </MarketingLayout>
  )
}
