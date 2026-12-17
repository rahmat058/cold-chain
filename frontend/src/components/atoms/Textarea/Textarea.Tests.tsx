import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Textarea } from './Textarea.Component'

describe('Textarea', () => {
  it('renders and accepts text', async () => {
    const onChange = vi.fn()
    render(<Textarea aria-label="Description" onChange={onChange} />)
    await userEvent.type(screen.getByRole('textbox', { name: 'Description' }), 'Compressor failure')
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Compressor failure')
    expect(onChange).toHaveBeenCalled()
  })
})
