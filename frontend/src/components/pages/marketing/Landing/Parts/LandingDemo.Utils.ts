// Project demo YouTube URL (used to build the autoplay privacy-enhanced embed).
export const DEMO_VIDEO_URL = 'https://www.youtube.com/embed/BppJL_EriLA?si=WuxFaWP-8JhZy7k2'

const youtubeIdPattern = /^[a-zA-Z0-9_-]{11}$/

export function getYouTubeVideoId(url: string): string | null {
  const trimmed = url.trim()
  if (!trimmed) return null

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }

  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase()
  let candidate: string | null = null

  if (host === 'youtu.be') {
    candidate = parsed.pathname.split('/').filter(Boolean)[0] ?? null
  } else if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (parsed.pathname === '/watch') {
      candidate = parsed.searchParams.get('v')
    } else {
      const segments = parsed.pathname.split('/').filter(Boolean)
      if (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live') {
        candidate = segments[1] ?? null
      }
    }
  }

  if (!candidate) return null
  const id = candidate.split(/[/?#]/)[0] ?? ''
  return youtubeIdPattern.test(id) ? id : null
}

export function buildYouTubeEmbedUrl(videoId: string, options: { autoplay: boolean; muted: boolean }): string {
  const params = new URLSearchParams({
    autoplay: options.autoplay ? '1' : '0',
    mute: options.muted ? '1' : '0',
    playsinline: '1',
    rel: '0',
  })
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`
}
