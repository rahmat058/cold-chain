import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Landing } from '../Landing.Layout'

describe('Landing navigation', () => {
  it('opens and closes the mobile menu', async () => {
    render(<Landing />)

    const toggle = screen.getByRole('button', { name: 'Toggle Menu' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById('mobile-menu')).toBeNull()

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const menu = document.getElementById('mobile-menu')
    expect(menu).not.toBeNull()
    expect(within(menu as HTMLElement).getByRole('link', { name: 'Features' })).toBeInTheDocument()
    expect(within(menu as HTMLElement).getByRole('link', { name: 'Get Started' })).toHaveAttribute('href', '/dashboard')

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await waitFor(() => expect(document.getElementById('mobile-menu')).toBeNull())
  })
})
