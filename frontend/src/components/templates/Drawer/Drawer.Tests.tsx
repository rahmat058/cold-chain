import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from './Drawer.Component'

describe('Drawer', () => {
  it('opens a titled drawer from its trigger', async () => {
    render(
      <Drawer>
        <DrawerTrigger render={<button type="button">Open drawer</button>} />
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Capacity details</DrawerTitle>
            <DrawerDescription>Remaining slots for the selected truck.</DrawerDescription>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Open drawer' }))
    expect(await screen.findByText('Capacity details')).toBeInTheDocument()
    expect(screen.getByText('Remaining slots for the selected truck.')).toHaveClass('text-text-secondary')
  })
})
