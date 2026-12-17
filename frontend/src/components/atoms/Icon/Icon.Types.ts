export type IconName =
  | 'alert-triangle'
  | 'arrow-right'
  | 'bell'
  | 'box'
  | 'calendar'
  | 'chart'
  | 'check'
  | 'chevron-down'
  | 'chevron-up'
  | 'clipboard'
  | 'clock'
  | 'grid'
  | 'home'
  | 'layers'
  | 'layout-dashboard'
  | 'map-pin'
  | 'menu'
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
}
