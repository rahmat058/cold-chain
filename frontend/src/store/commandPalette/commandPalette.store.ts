import { create } from 'zustand'
import type { CommandPaletteState } from './commandPalette.types'

export const useCommandPaletteStore = create<CommandPaletteState>()((set) => ({
  isOpen: false,
  openPalette: () => set({ isOpen: true }),
  closePalette: () => set({ isOpen: false }),
  togglePalette: () => set((state) => ({ isOpen: !state.isOpen })),
}))
