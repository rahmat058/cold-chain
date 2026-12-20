'use client'

import { useEffect, type ReactNode } from 'react'
import Lenis from 'lenis/react'

export function LandingMotion({ children }: { children: ReactNode }) {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-landing-reveal]'))

    if (typeof IntersectionObserver === 'undefined') {
      elements.forEach((element) => element.classList.add('is-visible'))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        })
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )

    elements.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [])

  return (
    <Lenis root options={{ lerp: 0.1, smoothWheel: true, anchors: { offset: -96 } }}>
      {children}
    </Lenis>
  )
}
