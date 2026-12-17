import {
  ArrowRight,
  Bell,
  Calendar,
  ChartColumn,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  FileText,
  House,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  MapPin,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Route,
  Search,
  Settings,
  Shield,
  ShieldPlus,
  Snowflake,
  Thermometer,
  TriangleAlert,
  Truck,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/utils/ClassNames.Utils'
import type { IconName, IconProps } from './Icon.Types'

const icons: Record<IconName, LucideIcon> = {
  'alert-triangle': TriangleAlert,
  'arrow-right': ArrowRight,
  bell: Bell,
  box: Package,
  calendar: Calendar,
  chart: ChartColumn,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-up': ChevronUp,
  clipboard: ClipboardList,
  clock: Clock,
  grid: LayoutGrid,
  home: House,
  layers: Layers,
  'layout-dashboard': LayoutDashboard,
  'map-pin': MapPin,
  menu: Menu,
  'panel-left-close': PanelLeftClose,
  'panel-left-open': PanelLeftOpen,
  pencil: Pencil,
  play: Play,
  plus: Plus,
  reports: FileText,
  'rotate-ccw': RotateCcw,
  route: Route,
  search: Search,
  settings: Settings,
  shield: Shield,
  'shield-plus': ShieldPlus,
  snowflake: Snowflake,
  thermometer: Thermometer,
  truck: Truck,
  x: X,
  zap: Zap,
}

export function Icon({ name, size = 20, strokeWidth = 1.8, className }: IconProps) {
  const LucideIconComponent = icons[name]

  return (
    <LucideIconComponent
      size={size}
      strokeWidth={strokeWidth}
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={cn('shrink-0', className)}
    />
  )
}
