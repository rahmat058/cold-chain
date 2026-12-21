import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Bell,
  Calendar,
  ChartColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleCheck,
  ClipboardList,
  Clock,
  Columns3,
  Ellipsis,
  FileText,
  House,
  Info,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Loader2,
  MapPin,
  Menu,
  OctagonX,
  Package,
  PanelLeft,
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
  Trash2,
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
  'arrow-down': ArrowDown,
  'arrow-right': ArrowRight,
  'arrow-up': ArrowUp,
  'arrow-up-down': ArrowUpDown,
  bell: Bell,
  box: Package,
  calendar: Calendar,
  chart: ChartColumn,
  check: Check,
  columns: Columns3,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  'circle-check': CircleCheck,
  clipboard: ClipboardList,
  clock: Clock,
  ellipsis: Ellipsis,
  grid: LayoutGrid,
  home: House,
  info: Info,
  layers: Layers,
  'layout-dashboard': LayoutDashboard,
  loader: Loader2,
  'map-pin': MapPin,
  menu: Menu,
  'octagon-x': OctagonX,
  'panel-left': PanelLeft,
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
  trash: Trash2,
  truck: Truck,
  x: X,
  zap: Zap,
}

export function Icon({ name, size = 20, strokeWidth = 1.8, className, style }: IconProps) {
  const LucideIconComponent = icons[name]

  return (
    <LucideIconComponent
      size={size}
      strokeWidth={strokeWidth}
      width={size}
      height={size}
      style={style}
      aria-hidden="true"
      focusable="false"
      className={cn('shrink-0', className)}
    />
  )
}
