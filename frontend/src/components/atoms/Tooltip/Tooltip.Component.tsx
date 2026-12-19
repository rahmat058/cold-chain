'use client'

import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'
import { cn } from '@/utils/ClassNames.Utils'
import type { TooltipContentProps, TooltipProps, TooltipProviderProps, TooltipTriggerProps } from './Tooltip.Types'

export function TooltipProvider({ delay = 0, ...props }: TooltipProviderProps) {
  return <TooltipPrimitive.Provider data-slot="tooltip-provider" delay={delay} {...props} />
}

export function Tooltip({ ...props }: TooltipProps) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

export function TooltipTrigger({ ...props }: TooltipTriggerProps) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

export function TooltipContent({
  className,
  side = 'top',
  sideOffset = 4,
  align = 'center',
  alignOffset = 0,
  children,
  ...props
}: TooltipContentProps) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-[60]">
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          data-side={side}
          className={cn(
            'relative z-[60] inline-flex w-fit max-w-xs items-center gap-1.5 rounded-md bg-navy-900 px-3 py-2 text-xs leading-4 text-white shadow-popover outline-none',
            'origin-(--transform-origin) duration-150 fade-in-0 fade-out-0 zoom-in-95 zoom-out-95 data-[ending-style]:animate-out data-[starting-style]:animate-in motion-reduce:animate-none',
            'data-[side=bottom]:slide-in-from-top-2 data-[side=bottom]:slide-out-to-top-2',
            'data-[side=left]:slide-in-from-right-2 data-[side=left]:slide-out-to-right-2',
            'data-[side=right]:slide-in-from-left-2 data-[side=right]:slide-out-to-left-2',
            'data-[side=top]:slide-in-from-bottom-2 data-[side=top]:slide-out-to-bottom-2',
            className,
          )}
          {...props}>
          {children}
          <TooltipPrimitive.Arrow
            data-side={side}
            className={cn(
              'z-[60] size-2.5 rotate-45 rounded-[2px] bg-navy-900 fill-navy-900',
              'data-[side=bottom]:-top-[5px] data-[side=left]:-right-[5px] data-[side=right]:-left-[5px] data-[side=top]:-bottom-[5px]',
            )}
          />
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}
