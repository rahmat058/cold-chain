import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MarketingLayout } from '@/components/templates'
import { LandingWatchDemo } from './LandingWatchDemo.Component'

function renderDemo(videoUrl?: string) {
  return render(
    <MarketingLayout>
      <LandingWatchDemo videoUrl={videoUrl} />
    </MarketingLayout>,
  )
}

describe('LandingWatchDemo', () => {
  it('opens the dialog with a graceful fallback when no video URL is configured', async () => {
    renderDemo()

    const trigger = screen.getByRole('button', { name: 'Watch Demo' })
    await userEvent.click(trigger)

    expect(await screen.findByRole('dialog', { name: 'ColdChain Pro demo' })).toBeInTheDocument()
    expect(screen.getByText('Demo video coming soon')).toBeInTheDocument()
    expect(screen.queryByTitle('ColdChain Pro product demo video')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Explore Dashboard/ })).toHaveAttribute('href', '/dashboard')
  })

  it('mounts the YouTube iframe when a valid URL is provided and closes with the close button', async () => {
    renderDemo('https://www.youtube.com/watch?v=dQw4w9WgXcQ')

    await userEvent.click(screen.getByRole('button', { name: 'Watch Demo' }))

    const iframe = await screen.findByTitle('ColdChain Pro product demo video')
    expect(iframe).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&mute=1&playsinline=1&rel=0',
    )

    await userEvent.click(screen.getByRole('button', { name: 'Close demo video' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('closes with Escape', async () => {
    renderDemo('https://youtu.be/dQw4w9WgXcQ')

    await userEvent.click(screen.getByRole('button', { name: 'Watch Demo' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
