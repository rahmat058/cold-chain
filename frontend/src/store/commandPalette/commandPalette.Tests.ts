import { beforeEach, describe, expect, it } from 'vitest'
import { useCommandPaletteStore } from './commandPalette.store'

describe('command palette store', () => {
  beforeEach(() => {
    useCommandPaletteStore.setState({ isOpen: false })
  })

  it('opens, closes and toggles the palette', () => {
    expect(useCommandPaletteStore.getState().isOpen).toBe(false)

    useCommandPaletteStore.getState().openPalette()
    expect(useCommandPaletteStore.getState().isOpen).toBe(true)

    useCommandPaletteStore.getState().togglePalette()
    expect(useCommandPaletteStore.getState().isOpen).toBe(false)

    useCommandPaletteStore.getState().togglePalette()
    expect(useCommandPaletteStore.getState().isOpen).toBe(true)

    useCommandPaletteStore.getState().closePalette()
    expect(useCommandPaletteStore.getState().isOpen).toBe(false)
  })
})
