import type { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import type { Command as CommandPrimitive } from 'cmdk'
import type { ComponentProps, ReactNode } from 'react'

export type CommandProps = ComponentProps<typeof CommandPrimitive>
export type CommandDialogProps = Omit<DialogPrimitive.Root.Props, 'children'> & {
  title?: string
  description?: string
  className?: string
  showCloseButton?: boolean
  children: ReactNode
}
export type CommandInputProps = ComponentProps<typeof CommandPrimitive.Input>
export type CommandListProps = ComponentProps<typeof CommandPrimitive.List>
export type CommandEmptyProps = ComponentProps<typeof CommandPrimitive.Empty>
export type CommandGroupProps = ComponentProps<typeof CommandPrimitive.Group>
export type CommandSeparatorProps = ComponentProps<typeof CommandPrimitive.Separator>
export type CommandItemProps = ComponentProps<typeof CommandPrimitive.Item>
export type CommandShortcutProps = ComponentProps<'span'>
