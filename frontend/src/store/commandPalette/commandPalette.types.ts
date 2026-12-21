export interface CommandPaletteState {
  isOpen: boolean
  openPalette: () => void
  closePalette: () => void
  togglePalette: () => void
}
