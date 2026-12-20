'use client'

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
  const videoId = getYouTubeVideoId(videoUrl)
  const embedUrl = videoId ? buildYouTubeEmbedUrl(videoId, { autoplay: true, muted: false }) : null

  return (
    <Dialog>
      <DialogTrigger
        render={<Button type="button" variant="secondary" size="lg" className="landing-secondary rounded-full" />}>
        <Icon name="play" size={16} strokeWidth={2} />
        Watch Demo
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-navy-950/80 backdrop-blur-md duration-300"
        className="w-[calc(100%-3rem)] max-w-5xl gap-0 overflow-visible rounded-3xl border border-white/10 bg-navy-950 p-0 text-sm text-text-on-brand shadow-popover duration-300 ease-out fade-in-0 fade-out-0 zoom-in-95 zoom-out-95 slide-in-from-bottom-2 slide-out-to-bottom-2 data-ending-style:animate-out data-starting-style:animate-in motion-reduce:animate-none sm:max-w-5xl">
        <DialogTitle className="sr-only">ColdChain Pro demo</DialogTitle>
        <DialogDescription className="sr-only">ColdChain Pro product demo video.</DialogDescription>

        <div className="relative overflow-hidden rounded-3xl bg-navy-950">
          <div className="relative aspect-video w-full">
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
        </div>

        <DialogClose
          render={
            <Button
              type="button"
              variant="destructive"
              size="icon"
              aria-label="Close demo video"
              className="absolute -top-5 -right-5 z-10 size-10 rounded-full border-danger bg-danger p-0 text-white shadow-card-hover transition-[scale,background-color,color] duration-200 hover:scale-105 hover:border-danger hover:bg-danger/90 hover:text-white hover:shadow-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 active:scale-95 motion-reduce:transform-none motion-reduce:transition-none"
            />
          }>
          <Icon name="x" size={18} strokeWidth={2} />
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}
