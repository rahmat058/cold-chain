export type IconName =
  | 'alert-triangle'
  | 'arrow-right'
  | 'bell'
  | 'box'
  | 'calendar'
  | 'chart'
  | 'check'
  | 'chevron-down'
  | 'clipboard'
  | 'clock'
  | 'grid'
  | 'home'
  | 'layers'
  | 'layout-dashboard'
  | 'map-pin'
  | 'menu'
  | 'pencil'
  | 'play'
  | 'plus'
  | 'reports'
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
}
