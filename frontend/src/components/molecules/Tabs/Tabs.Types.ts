import type { Tabs as TabsPrimitive } from '@base-ui/react/tabs'

export type TabsProps = TabsPrimitive.Root.Props
export type TabsVariant = 'default' | 'line'
export type TabsListProps = TabsPrimitive.List.Props & { variant?: TabsVariant }
export type TabsTriggerProps = TabsPrimitive.Tab.Props
export type TabsContentProps = TabsPrimitive.Panel.Props
