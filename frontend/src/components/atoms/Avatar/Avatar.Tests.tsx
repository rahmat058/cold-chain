import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount } from './Avatar.Component'

describe('Avatar', () => {
  it('renders a fallback avatar with a status badge', () => {
    const { container } = render(
      <Avatar size="lg">
        <AvatarFallback>OT</AvatarFallback>
        <AvatarBadge />
      </Avatar>,
    )

    expect(screen.getByText('OT')).toHaveClass('bg-surface-subtle')
    expect(container.querySelector('[data-slot="avatar"]')).toHaveAttribute('data-size', 'lg')
    expect(container.querySelector('[data-slot="avatar-badge"]')).not.toBeNull()
  })

  it('renders an avatar group and count', () => {
    const { container } = render(
      <AvatarGroup>
        <Avatar>
          <AvatarFallback>A</AvatarFallback>
        </Avatar>
        <AvatarGroupCount>+2</AvatarGroupCount>
      </AvatarGroup>,
    )

    expect(screen.getByText('+2')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="avatar-group"]')).not.toBeNull()
  })
})
