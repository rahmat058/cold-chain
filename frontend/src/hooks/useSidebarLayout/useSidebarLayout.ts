import { useCallback, useState } from 'react'

export function useSidebarLayout() {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)

  const openMobileSidebar = useCallback(() => setIsMobileSidebarOpen(true), [])
  const closeMobileSidebar = useCallback(() => setIsMobileSidebarOpen(false), [])
  const toggleSidebarCollapsed = useCallback(() => setIsSidebarCollapsed((current) => !current), [])

  return {
    isMobileSidebarOpen,
    isSidebarCollapsed,
    openMobileSidebar,
    closeMobileSidebar,
    toggleSidebarCollapsed,
  }
}
