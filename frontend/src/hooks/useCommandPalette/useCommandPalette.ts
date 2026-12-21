import { useCommandPaletteStore } from '@/store/commandPalette'

export function useCommandPalette() {
  const isOpen = useCommandPaletteStore((state) => state.isOpen)
  const openPalette = useCommandPaletteStore((state) => state.openPalette)
  const closePalette = useCommandPaletteStore((state) => state.closePalette)
  const togglePalette = useCommandPaletteStore((state) => state.togglePalette)

  return { isOpen, openPalette, closePalette, togglePalette }
}
