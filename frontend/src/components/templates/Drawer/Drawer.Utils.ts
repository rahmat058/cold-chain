'use client'

import { createContext, useContext } from 'react'
import type { DrawerContextProps } from './Drawer.Types'

export const DrawerContext = createContext<DrawerContextProps | null>(null)

export function useDrawer() {
  const context = useContext(DrawerContext)

  if (!context) {
    throw new Error('useDrawer must be used within a Drawer.')
  }

  return context
}
