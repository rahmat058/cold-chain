import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from './Empty.Component'

describe('Empty', () => {
  it('renders an empty state with icon media, title and description', () => {
    render(
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">!</EmptyMedia>
          <EmptyTitle>No trucks yet</EmptyTitle>
          <EmptyDescription>Add the first truck to start planning capacity.</EmptyDescription>
        </EmptyHeader>
      </Empty>,
    )
    expect(screen.getByText('No trucks yet')).toHaveClass('text-text-primary')
    expect(screen.getByText('Add the first truck to start planning capacity.')).toHaveClass('text-text-secondary')
    expect(screen.getByText('!')).toHaveClass('bg-surface-subtle')
  })
})
