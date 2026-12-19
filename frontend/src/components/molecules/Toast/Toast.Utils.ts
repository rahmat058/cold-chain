'use client'

import { Toast as ToastPrimitive } from '@base-ui/react/toast'
import type { NotifyOptions, ToastTone } from './Toast.Types'

export const toast = ToastPrimitive.createToastManager()
export const createToastManager = ToastPrimitive.createToastManager
export const useToastManager = ToastPrimitive.useToastManager

export function notify({ title, description, tone = 'info', timeout = 5000 }: NotifyOptions) {
  return toast.add({
    title,
    description,
    type: tone,
    timeout,
    priority: tone === 'danger' ? 'high' : 'low',
  })
}

export function notifySuccess(title: string, description?: string) {
  return notify({ tone: 'success', title, description })
}

export function notifyInfo(title: string, description?: string) {
  return notify({ tone: 'info', title, description })
}

export function notifyWarning(title: string, description?: string) {
  return notify({ tone: 'warning', title, description })
}

export function notifyDanger(title: string, description?: string) {
  return notify({ tone: 'danger', title, description })
}

export type { NotifyOptions, ToastTone }
