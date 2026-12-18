'use client'

import { Popover as PopoverPrimitive } from '@base-ui/react/popover'
import { cn } from '@/utils/ClassNames.Utils'
import type {
  PopoverContentProps,
  PopoverDescriptionProps,
  PopoverHeaderProps,
  PopoverProps,
  PopoverTitleProps,
  PopoverTriggerProps,
} from './Popover.Types'

export function Popover({ ...props }: PopoverProps) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />
}

export function PopoverTrigger({ ...props }: PopoverTriggerProps) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />
}

export function PopoverContent({
  className,
  align = 'center',
  alignOffset = 0,
  side = 'bottom',
  sideOffset = 4,
  ...props
}: PopoverContentProps) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-[60]">
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          data-side={side}
          className={cn(
            'z-[60] flex w-72 flex-col gap-2.5 rounded-xl border border-slate-200 bg-surface p-3 text-sm text-text-primary shadow-popover outline-none',
            'duration-150 fade-in-0 fade-out-0 zoom-in-95 zoom-out-95 data-[ending-style]:animate-out data-[starting-style]:animate-in motion-reduce:animate-none',
            'data-[side=bottom]:slide-in-from-top-2 data-[side=bottom]:slide-out-to-top-2',
            'data-[side=left]:slide-in-from-right-2 data-[side=left]:slide-out-to-right-2',
            'data-[side=right]:slide-in-from-left-2 data-[side=right]:slide-out-to-left-2',
            'data-[side=top]:slide-in-from-bottom-2 data-[side=top]:slide-out-to-bottom-2',
            className,
          )}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  )
}

export function PopoverHeader({ className, ...props }: PopoverHeaderProps) {
  return <div data-slot="popover-header" className={cn('flex flex-col gap-0.5 text-sm', className)} {...props} />
}

export function PopoverTitle({ className, ...props }: PopoverTitleProps) {
  return <PopoverPrimitive.Title data-slot="popover-title" className={cn('font-semibold', className)} {...props} />
}

export function PopoverDescription({ className, ...props }: PopoverDescriptionProps) {
  return (
    <PopoverPrimitive.Description
      data-slot="popover-description"
      className={cn('text-text-secondary', className)}
      {...props}
    />
  )
}
