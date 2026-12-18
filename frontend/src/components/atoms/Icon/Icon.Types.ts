import type { CSSProperties } from 'react'

export type IconName =
  | 'alert-triangle'
  | 'arrow-right'
  | 'bell'
  | 'box'
  | 'calendar'
  | 'chart'
  | 'check'
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-up'
  | 'circle-check'
  | 'ellipsis'
  | 'clipboard'
  | 'clock'
  | 'grid'
  | 'home'
  | 'info'
  | 'layers'
  | 'layout-dashboard'
  | 'loader'
  | 'map-pin'
  | 'menu'
  | 'octagon-x'
  | 'panel-left'
  | 'panel-left-close'
  | 'panel-left-open'
  | 'pencil'
  | 'play'
  | 'plus'
  | 'reports'
  | 'rotate-ccw'
  | 'route'
  | 'search'
  | 'settings'
  | 'shield'
  | 'shield-plus'
  | 'snowflake'
  | 'thermometer'
  | 'truck'
  | 'x'
  | 'zap'

export interface IconProps {
  name: IconName
  size?: number
  strokeWidth?: number
  className?: string
  style?: CSSProperties
}
