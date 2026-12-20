'use client'

import { useReducedMotion } from 'motion/react'
import { Button, Icon, LinkButton } from '@/components/atoms'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/templates'
import type { LandingWatchDemoProps } from './LandingWatchDemo.Types'
import { buildYouTubeEmbedUrl, DEMO_VIDEO_URL, getYouTubeVideoId } from './LandingDemo.Utils'

export function LandingWatchDemo({ videoUrl = DEMO_VIDEO_URL }: LandingWatchDemoProps) {
  const reduceMotion = useReducedMotion()
  const videoId = getYouTubeVideoId(videoUrl)
  const embedUrl = videoId ? buildYouTubeEmbedUrl(videoId, { autoplay: !reduceMotion, muted: true }) : null

  return (
    <Dialog>
      <DialogTrigger
        render={<Button type="button" variant="secondary" size="lg" className="landing-secondary rounded-full" />}>
        <Icon name="play" size={16} strokeWidth={2} />
        Watch Demo
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-navy-950/75 backdrop-blur-md duration-300"
        className="w-[calc(100%-1.5rem)] max-w-4xl gap-0 overflow-hidden rounded-3xl border border-white/10 bg-navy-950 p-0 text-sm text-text-on-brand shadow-popover duration-300 ease-out fade-in-0 fade-out-0 zoom-in-95 zoom-out-95 slide-in-from-bottom-2 slide-out-to-bottom-2 data-ending-style:animate-out data-starting-style:animate-in motion-reduce:animate-none sm:max-w-4xl">
        <div className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <DialogTitle className="text-base font-bold text-text-on-brand sm:text-lg">ColdChain Pro demo</DialogTitle>
            <DialogDescription className="mt-1 text-xs text-brand-100 sm:text-sm">
              See how slot allocation, emergency reporting and rescue planning work in the console.
            </DialogDescription>
          </div>
          <DialogClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close demo video"
                className="shrink-0 border-transparent bg-white/10 text-text-on-brand hover:bg-white/20 hover:text-text-on-brand"
              />
            }>
            <Icon name="x" size={16} strokeWidth={2} />
          </DialogClose>
        </div>

        <div className="relative aspect-video w-full bg-navy-950">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title="ColdChain Pro product demo video"
              className="absolute inset-0 h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              loading="eager"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-navy-900 px-6 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-text-on-brand">
                <Icon name="play" size={20} strokeWidth={2} />
              </span>
              <div className="space-y-1">
                <p className="text-base font-bold text-text-on-brand">Demo video coming soon</p>
                <p className="max-w-sm text-sm leading-relaxed text-brand-100">
                  The walkthrough is being prepared. Explore the live operations console in the meantime.
                </p>
              </div>
              <LinkButton href="/dashboard" size="sm" className="landing-cta rounded-full">
                Explore Dashboard
                <Icon name="arrow-right" size={14} strokeWidth={2} />
              </LinkButton>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
