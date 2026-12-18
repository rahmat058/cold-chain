import type { useRender } from '@base-ui/react/use-render'
import type { ComponentProps } from 'react'
import type { SeparatorProps, TooltipContentProps } from '@/components/atoms'

export interface SidebarContextProps {
  state: 'expanded' | 'collapsed'
  open: boolean
  setOpen: (open: boolean) => void
  openMobile: boolean
  setOpenMobile: (open: boolean) => void
  isMobile: boolean
  toggleSidebar: () => void
}

export type SidebarProviderProps = ComponentProps<'div'> & {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export type SidebarProps = ComponentProps<'div'> & {
  side?: 'left' | 'right'
  variant?: 'sidebar' | 'floating' | 'inset'
  collapsible?: 'offcanvas' | 'icon' | 'none'
}

export type SidebarTriggerProps = ComponentProps<'button'>
export type SidebarRailProps = ComponentProps<'button'>
export type SidebarInsetProps = ComponentProps<'main'>
export type SidebarInputProps = ComponentProps<'input'> & { invalid?: boolean }
export type SidebarHeaderProps = ComponentProps<'div'>
export type SidebarFooterProps = ComponentProps<'div'>
export type SidebarSeparatorProps = SeparatorProps
export type SidebarContentProps = ComponentProps<'div'>
export type SidebarGroupProps = ComponentProps<'div'>
export type SidebarGroupLabelProps = useRender.ComponentProps<'div'> & ComponentProps<'div'>
export type SidebarGroupActionProps = useRender.ComponentProps<'button'> & ComponentProps<'button'>
export type SidebarGroupContentProps = ComponentProps<'div'>
export type SidebarMenuProps = ComponentProps<'ul'>
export type SidebarMenuItemProps = ComponentProps<'li'>
export type SidebarMenuButtonVariant = 'default' | 'outline'
export type SidebarMenuButtonSize = 'default' | 'sm' | 'lg'
export type SidebarMenuButtonProps = useRender.ComponentProps<'button'> &
  ComponentProps<'button'> & {
    isActive?: boolean
    tooltip?: string | TooltipContentProps
    variant?: SidebarMenuButtonVariant
    size?: SidebarMenuButtonSize
  }
export type SidebarMenuActionProps = useRender.ComponentProps<'button'> &
  ComponentProps<'button'> & {
    showOnHover?: boolean
  }
export type SidebarMenuBadgeProps = ComponentProps<'div'>
export type SidebarMenuSkeletonProps = ComponentProps<'div'> & {
  showIcon?: boolean
}
export type SidebarMenuSubProps = ComponentProps<'ul'>
export type SidebarMenuSubItemProps = ComponentProps<'li'>
export type SidebarMenuSubButtonProps = useRender.ComponentProps<'a'> &
  ComponentProps<'a'> & {
    size?: 'sm' | 'md'
    isActive?: boolean
  }
