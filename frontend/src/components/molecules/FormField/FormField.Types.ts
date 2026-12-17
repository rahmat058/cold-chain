import type { ReactNode } from 'react'

export interface FormFieldProps {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  className?: string
  children: ReactNode
}
