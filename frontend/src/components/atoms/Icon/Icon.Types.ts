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
  | 'layers'
  | 'layout-dashboard'
  | 'map-pin'
  | 'route'
  | 'search'
  | 'settings'
  | 'shield'
  | 'snowflake'
  | 'thermometer'
  | 'truck'
  | 'zap'

export interface IconProps {
  name: IconName
  size?: number
  strokeWidth?: number
  className?: string
}
