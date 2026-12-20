import { describe, expect, it } from 'vitest'
import { buildYouTubeEmbedUrl, getYouTubeVideoId } from './LandingDemo.Utils'

describe('LandingDemo utilities', () => {
  it('extracts a video id from standard YouTube URLs', () => {
    expect(getYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    expect(getYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    expect(getYouTubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    expect(getYouTubeVideoId('https://www.youtube.com/embed/BppJL_EriLA?si=WuxFaWP-8JhZy7k2')).toBe('BppJL_EriLA')
    expect(getYouTubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
  })

  it('returns null for empty, malformed or non-YouTube URLs', () => {
    expect(getYouTubeVideoId('')).toBeNull()
    expect(getYouTubeVideoId('not-a-url')).toBeNull()
    expect(getYouTubeVideoId('https://example.com/watch?v=dQw4w9WgXcQ')).toBeNull()
    expect(getYouTubeVideoId('https://www.youtube.com/watch?v=short')).toBeNull()
  })

  it('builds privacy-enhanced embed URLs with the expected playback options', () => {
    expect(buildYouTubeEmbedUrl('dQw4w9WgXcQ', { autoplay: true, muted: true })).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&mute=1&playsinline=1&rel=0',
    )
    expect(buildYouTubeEmbedUrl('dQw4w9WgXcQ', { autoplay: true, muted: false })).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&mute=0&playsinline=1&rel=0',
    )
    expect(buildYouTubeEmbedUrl('dQw4w9WgXcQ', { autoplay: false, muted: true })).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=0&mute=1&playsinline=1&rel=0',
    )
  })
})
