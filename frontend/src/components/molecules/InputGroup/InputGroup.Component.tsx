'use client'

import { cva } from 'class-variance-authority'
import { Button, Input, Textarea } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type {
  InputGroupAddonProps,
  InputGroupButtonProps,
  InputGroupInputProps,
  InputGroupProps,
  InputGroupTextareaProps,
  InputGroupTextProps,
} from './InputGroup.Types'

export function InputGroup({ className, ...props }: InputGroupProps) {
  return (
    <div
      data-slot="input-group"
      role="group"
      className={cn(
        'group/input-group relative flex h-9 w-full min-w-0 items-center rounded-lg border border-slate-200 bg-surface-subtle text-sm text-text-primary transition-colors outline-none focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20 has-disabled:opacity-60 has-[[data-slot][aria-invalid=true]]:border-rose-400 has-[[data-slot][aria-invalid=true]]:ring-2 has-[[data-slot][aria-invalid=true]]:ring-rose-500/20 has-[>textarea]:h-auto',
        className,
      )}
      {...props}
    />
  )
}

const inputGroupAddonVariants = cva(
  'flex h-auto cursor-text items-center justify-center gap-2 py-1.5 text-sm font-medium text-text-secondary select-none group-data-[disabled=true]/input-group:opacity-50 [&>kbd]:rounded-md [&>svg:not([class*="size-"])]:size-4',
  {
    variants: {
      align: {
        'inline-start': 'order-first pl-2.5 has-[>button]:ml-[-0.3rem]',
        'inline-end': 'order-last pr-2.5 has-[>button]:mr-[-0.3rem]',
        'block-start': 'order-first w-full justify-start px-3 pt-2',
        'block-end': 'order-last w-full justify-start px-3 pb-2',
      },
    },
    defaultVariants: {
      align: 'inline-start',
    },
  },
)

export function InputGroupAddon({ className, align = 'inline-start', onClick, ...props }: InputGroupAddonProps) {
  return (
    <div
      role="group"
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      onClick={(event) => {
        onClick?.(event)
        if ((event.target as HTMLElement).closest('button')) {
          return
        }
        event.currentTarget.parentElement?.querySelector('input')?.focus()
      }}
      {...props}
    />
  )
}

const inputGroupButtonVariants = cva('flex items-center gap-2 text-sm shadow-none', {
  variants: {
    size: {
      xs: 'h-6 gap-1 rounded-md px-1.5 [&>svg:not([class*="size-"])]:size-3.5',
      sm: 'h-8 px-2.5',
      'icon-xs': 'size-6 rounded-md p-0 has-[>svg]:p-0',
      'icon-sm': 'size-8 p-0 has-[>svg]:p-0',
    },
  },
  defaultVariants: {
    size: 'xs',
  },
})

export function InputGroupButton({
  className,
  type = 'button',
  variant = 'ghost',
  size = 'xs',
  ...props
}: InputGroupButtonProps) {
  return (
    <Button
      type={type}
      data-size={size}
      variant={variant}
      size="sm"
      className={cn(inputGroupButtonVariants({ size }), className)}
      {...props}
    />
  )
}

export function InputGroupText({ className, ...props }: InputGroupTextProps) {
  return (
    <span
      className={cn(
        'flex items-center gap-2 text-sm text-text-secondary [&_svg]:pointer-events-none [&_svg:not([class*="size-"])]:size-4',
        className,
      )}
      {...props}
    />
  )
}

export function InputGroupInput({ className, ...props }: InputGroupInputProps) {
  return (
    <Input
      data-slot="input-group-control"
      className={cn(
        'h-auto flex-1 rounded-none border-0 bg-transparent px-3 shadow-none focus:border-transparent focus:ring-0 disabled:bg-transparent',
        className,
      )}
      {...props}
    />
  )
}

export function InputGroupTextarea({ className, ...props }: InputGroupTextareaProps) {
  return (
    <Textarea
      data-slot="input-group-control"
      className={cn(
        'flex-1 resize-none rounded-none border-0 bg-transparent px-3 py-2 shadow-none focus:border-transparent focus:ring-0 disabled:bg-transparent',
        className,
      )}
      {...props}
    />
  )
}
