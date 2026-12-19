'use client'

import { Button, Icon } from '@/components/atoms'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/molecules'
import { cn } from '@/utils/ClassNames.Utils'
import { bdDivisions, findDistrictLocation } from '@/utils/Location.Utils'
import type { LocationPickerProps } from './LocationPicker.Types'

export function LocationPicker({
  id,
  value,
  placeholder,
  disabled = false,
  invalid = false,
  onSelect,
}: LocationPickerProps) {
  const selectedDivision = value ? findDistrictLocation(value)?.divisionName : undefined

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-invalid={invalid || undefined}
            className={cn(
              'h-9 w-full justify-between rounded-lg border-border bg-surface-subtle px-3.5 py-2 text-left text-sm font-normal text-text-primary hover:border-slate-300 hover:bg-surface-subtle',
              invalid && 'border-danger ring-2 ring-danger/20',
            )}
          />
        }>
        <span className={cn('truncate', !value && 'text-text-muted')}>{value || placeholder}</span>
        <Icon name="chevron-down" size={16} strokeWidth={2} className="text-text-muted" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="custom-scroll max-h-80 w-56 overflow-y-auto">
        {bdDivisions.map((division) => (
          <DropdownMenuSub key={division.id}>
            <DropdownMenuSubTrigger className={cn('py-2', division.name === selectedDivision && 'text-brand-600')}>
              <Icon name="map-pin" size={16} strokeWidth={1.8} className="text-slate-400" />
              <span className="flex-1">{division.name}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="custom-scroll max-h-72 w-48 overflow-y-auto">
              {division.districts.map((district) => (
                <DropdownMenuItem key={district.id} className="py-2" onClick={() => onSelect(district.name)}>
                  <Icon name="map-pin" size={14} strokeWidth={1.8} className="text-slate-400" />
                  <span className="flex-1">{district.name}</span>
                  {value === district.name ? (
                    <Icon name="check" size={14} strokeWidth={2} className="text-brand-600" />
                  ) : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
