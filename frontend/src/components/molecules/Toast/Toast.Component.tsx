'use client'

import { Toast as ToastPrimitive } from '@base-ui/react/toast'
import { Button, Icon, type IconName } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import { toast } from './Toast.Utils'
import type {
  ToasterProps,
  ToastActionProps,
  ToastCloseProps,
  ToastContentProps,
  ToastDescriptionProps,
  ToastIconProps,
  ToastPortalProps,
  ToastProps,
  ToastProviderProps,
  ToastTitleProps,
  ToastViewportProps,
} from './Toast.Types'

const toastManagerInstance = toast

interface ToastToneStyle {
  card: string
  icon: string
  ring: string
}

const defaultToastTone: ToastToneStyle = {
  card: 'border-border',
  icon: 'bg-slate-100 text-slate-600',
  ring: 'ring-slate-200',
}

const toastToneMeta: Record<string, ToastToneStyle> = {
  success: {
    card: 'border-emerald-200',
    icon: 'bg-emerald-50 text-emerald-600',
    ring: 'ring-emerald-200',
  },
  info: {
    card: 'border-sky-200',
    icon: 'bg-sky-50 text-sky-600',
    ring: 'ring-sky-200',
  },
  warning: {
    card: 'border-amber-200',
    icon: 'bg-amber-50 text-amber-600',
    ring: 'ring-amber-200',
  },
  danger: {
    card: 'border-rose-200',
    icon: 'bg-rose-50 text-rose-600',
    ring: 'ring-rose-200',
  },
  error: {
    card: 'border-rose-200',
    icon: 'bg-rose-50 text-rose-600',
    ring: 'ring-rose-200',
  },
  loading: defaultToastTone,
}

export function ToastProvider({ ...props }: ToastProviderProps) {
  return <ToastPrimitive.Provider {...props} />
}

export function ToastPortal({ ...props }: ToastPortalProps) {
  return <ToastPrimitive.Portal data-slot="toast-portal" {...props} />
}

export function ToastViewport({ className, ...props }: ToastViewportProps) {
  return (
    <ToastPrimitive.Viewport
      data-slot="toast-viewport"
      className={cn(
        'pointer-events-none fixed top-4 right-4 left-4 z-[60] flex w-auto flex-col gap-3 outline-none sm:left-auto sm:w-full sm:max-w-sm',
        className,
      )}
      {...props}
    />
  )
}

export function Toast({ className, ...props }: ToastProps) {
  return (
    <ToastPrimitive.Root
      data-slot="toast"
      className={cn(
        'group/toast pointer-events-auto relative w-full origin-top-right rounded-xl border border-border bg-surface text-text-primary shadow-popover outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
        'transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform',
        'data-starting-style:translate-x-[110%] data-starting-style:opacity-0',
        'data-ending-style:translate-x-[110%] data-ending-style:opacity-0',
        'motion-reduce:transition-none',
        className,
      )}
      {...props}
    />
  )
}

export function ToastContent({ className, ...props }: ToastContentProps) {
  return (
    <ToastPrimitive.Content
      data-slot="toast-content"
      className={cn('flex items-start gap-3 p-4', className)}
      {...props}
    />
  )
}

export function ToastTitle({ className, ...props }: ToastTitleProps) {
  return (
    <ToastPrimitive.Title
      data-slot="toast-title"
      className={cn('text-sm leading-5 font-semibold text-text-primary', className)}
      {...props}
    />
  )
}

export function ToastDescription({ className, ...props }: ToastDescriptionProps) {
  return (
    <ToastPrimitive.Description
      data-slot="toast-description"
      className={cn('mt-0.5 text-sm leading-5 text-text-secondary', className)}
      {...props}
    />
  )
}

export function ToastAction({
  className,
  render = <Button variant="outline" size="sm" />,
  ...props
}: ToastActionProps) {
  return (
    <ToastPrimitive.Action data-slot="toast-action" render={render} className={cn('shrink-0', className)} {...props} />
  )
}

export function ToastClose({
  className,
  children,
  render = <Button variant="ghost" size="icon-sm" />,
  ...props
}: ToastCloseProps) {
  return (
    <ToastPrimitive.Close
      data-slot="toast-close"
      aria-label="Close toast"
      render={render}
      className={cn(
        'relative shrink-0 text-text-muted after:absolute after:-inset-2 after:content-[""] hover:text-text-primary',
        className,
      )}
      {...props}>
      {children ?? <Icon name="x" size={16} strokeWidth={2} />}
    </ToastPrimitive.Close>
  )
}

export function ToastIcon({ type }: ToastIconProps) {
  let iconName: IconName | null = null
  let iconTone = 'info'

  if (type === 'success') {
    iconName = 'circle-check'
    iconTone = 'success'
  }

  if (type === 'info') {
    iconName = 'info'
    iconTone = 'info'
  }

  if (type === 'warning') {
    iconName = 'alert-triangle'
    iconTone = 'warning'
  }

  if (type === 'danger' || type === 'error') {
    iconName = 'octagon-x'
    iconTone = 'danger'
  }

  if (type === 'loading') {
    iconName = 'loader'
    iconTone = 'loading'
  }

  if (!iconName) {
    return null
  }

  const tone = toastToneMeta[iconTone] ?? defaultToastTone

  return (
    <span
      data-slot="toast-icon"
      data-tone={iconTone}
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-full ring-1 [&_svg]:pointer-events-none',
        tone.icon,
        tone.ring,
      )}>
      <Icon name={iconName} size={17} strokeWidth={2} className={cn(type === 'loading' && 'animate-spin')} />
    </span>
  )
}

export function ToastList() {
  const { toasts } = ToastPrimitive.useToastManager()

  return toasts.map((toastItem) => {
    const tone = (toastItem.type && toastToneMeta[toastItem.type]?.card) || defaultToastTone.card
    return (
      <Toast key={toastItem.id} toast={toastItem} className={tone}>
        <ToastContent>
          <ToastIcon type={toastItem.type} />
          <div className="flex min-w-0 flex-1 flex-col">
            <ToastTitle />
            <ToastDescription />
          </div>
          <ToastAction />
          <ToastClose />
        </ToastContent>
      </Toast>
    )
  })
}

export function Toaster({ children, toastManager = toastManagerInstance, ...props }: ToasterProps) {
  return (
    <ToastProvider toastManager={toastManager} {...props}>
      {children}
      <ToastPortal>
        <ToastViewport>
          <ToastList />
        </ToastViewport>
      </ToastPortal>
    </ToastProvider>
  )
}
