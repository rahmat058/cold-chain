import type { ComponentProps } from 'react'

export type FieldSetProps = ComponentProps<'fieldset'>
export type FieldLegendProps = ComponentProps<'legend'> & { variant?: 'legend' | 'label' }
export type FieldGroupProps = ComponentProps<'div'>
export type FieldOrientation = 'vertical' | 'horizontal' | 'responsive'
export type FieldProps = ComponentProps<'div'> & { orientation?: FieldOrientation }
export type FieldContentProps = ComponentProps<'div'>
export type FieldLabelProps = ComponentProps<'label'>
export type FieldTitleProps = ComponentProps<'div'>
export type FieldDescriptionProps = ComponentProps<'p'>
export type FieldSeparatorProps = ComponentProps<'div'>
export type FieldErrorProps = ComponentProps<'div'> & {
  errors?: Array<{ message?: string } | undefined>
}
