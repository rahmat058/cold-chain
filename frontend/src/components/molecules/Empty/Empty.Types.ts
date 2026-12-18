import type { ComponentProps } from 'react'

export type EmptyProps = ComponentProps<'div'>
export type EmptyHeaderProps = ComponentProps<'div'>
export type EmptyMediaVariant = 'default' | 'icon'
export type EmptyMediaProps = ComponentProps<'div'> & { variant?: EmptyMediaVariant }
export type EmptyTitleProps = ComponentProps<'div'>
export type EmptyDescriptionProps = ComponentProps<'p'>
export type EmptyContentProps = ComponentProps<'div'>
