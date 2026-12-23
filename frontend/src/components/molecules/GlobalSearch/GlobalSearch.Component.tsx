'use client'

import { Icon, type IconName } from '@/components/atoms'
import type { GlobalSearchGroup } from '@/hooks/useGlobalSearch'
import { useGlobalSearch } from '@/hooks/useGlobalSearch'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/molecules/Command'
import type { GlobalQuickLink } from './GlobalSearch.Types'

const quickLinks: GlobalQuickLink[] = [
  { href: '/dashboard', label: 'Dashboard', description: 'Operations overview', icon: 'home' },
  { href: '/trucks', label: 'Trucks', description: 'Fleet capacity and zones', icon: 'truck' },
  { href: '/bookings', label: 'Bookings', description: 'Shipments and allocations', icon: 'box' },
  { href: '/emergencies', label: 'Emergencies', description: 'Incidents and rescue planning', icon: 'alert-triangle' },
  { href: '/rescue-plans', label: 'Rescue Operations', description: 'Generated rescue plans', icon: 'shield-plus' },
  { href: '/simulations', label: 'Load Tests', description: 'Flash surge and retry storm runs', icon: 'zap' },
  { href: '/audit-logs', label: 'Audit log', description: 'Append-only event history', icon: 'reports' },
]

const entityIcons: Record<GlobalSearchGroup['entityType'], IconName> = {
  TRUCK: 'truck',
  BOOKING: 'box',
  EMERGENCY: 'alert-triangle',
  RESCUE_PLAN: 'shield-plus',
  LOCATION: 'map-pin',
}

export function GlobalSearch() {
  const {
    isOpen,
    openPalette,
    closePalette,
    query,
    setQuery,
    groups,
    isLoading,
    isError,
    error,
    navigateTo,
    selectResult,
    retry,
  } = useGlobalSearch()
  const trimmedQuery = query.trim()

  return (
    <CommandDialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          openPalette()
        } else {
          closePalette()
        }
      }}
      title="Global search"
      description="Search trucks, bookings, emergencies, rescue plans and locations.">
      <Command shouldFilter={false}>
        <CommandInput
          placeholder="Search shipments, trucks, emergencies, locations…"
          aria-label="Search shipments, trucks, emergencies, locations"
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          {isLoading ? (
            <div role="status" className="flex items-center gap-2 px-3 py-6 text-sm text-text-secondary">
              <Icon name="loader" size={16} strokeWidth={2} className="animate-spin motion-reduce:animate-none" />
              Searching…
            </div>
          ) : null}

          {isError ? (
            <div role="alert" className="flex flex-col gap-2 px-3 py-5 text-sm text-rose-700">
              <p className="m-0">{error}</p>
              <button
                type="button"
                className="self-start text-xs font-semibold text-brand-600 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                onClick={retry}>
                Try again
              </button>
            </div>
          ) : null}

          {!isLoading && !isError && trimmedQuery.length === 0 ? (
            <CommandGroup heading="Quick navigation">
              {quickLinks.map((link) => (
                <CommandItem key={link.href} value={`quick-${link.href}`} onSelect={() => navigateTo(link.href)}>
                  <Icon name={link.icon} size={16} strokeWidth={1.8} className="text-text-secondary" />
                  <span className="flex min-w-0 flex-col">
                    <span className="font-medium">{link.label}</span>
                    <span className="text-xs text-text-secondary">{link.description}</span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}

          {!isLoading && !isError && trimmedQuery.length > 0 ? (
            <>
              {groups.map((group) => (
                <CommandGroup key={group.entityType} heading={group.label}>
                  {group.results.map((result) => (
                    <CommandItem
                      key={`${result.entityType}-${result.id}`}
                      value={`${result.entityType}-${result.id}`}
                      onSelect={() => selectResult(result)}>
                      <Icon
                        name={entityIcons[result.entityType]}
                        size={16}
                        strokeWidth={1.8}
                        className="text-text-secondary"
                      />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">{result.title}</span>
                        <span className="truncate text-xs text-text-secondary">{result.subtitle}</span>
                      </span>
                      {result.reference ? <CommandShortcut>{result.reference}</CommandShortcut> : null}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
              {groups.length === 0 ? <CommandEmpty>No results for “{trimmedQuery}”.</CommandEmpty> : null}
            </>
          ) : null}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
