import type { ComponentProps } from 'react'
import type { ButtonProps } from '@/components/atoms'

export type InputGroupProps = ComponentProps<'div'>
export type InputGroupAddonAlign = 'inline-start' | 'inline-end' | 'block-start' | 'block-end'
export type InputGroupAddonProps = ComponentProps<'div'> & { align?: InputGroupAddonAlign }
export type InputGroupButtonSize = 'xs' | 'sm' | 'icon-xs' | 'icon-sm'
export type InputGroupButtonProps = Omit<ButtonProps, 'size' | 'type'> & {
  size?: InputGroupButtonSize
  type?: 'button' | 'submit' | 'reset'
}
export type InputGroupTextProps = ComponentProps<'span'>
export type InputGroupInputProps = ComponentProps<'input'>
export type InputGroupTextareaProps = ComponentProps<'textarea'>
