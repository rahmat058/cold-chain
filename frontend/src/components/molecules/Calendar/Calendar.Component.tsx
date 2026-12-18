'use client'

import { useEffect, useRef } from 'react'
import { DayPicker, getDefaultClassNames } from 'react-day-picker'
import { Button, Icon, buttonClassName, type IconName } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { CalendarDayButtonProps, CalendarProps } from './Calendar.Types'

export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = 'label',
  buttonVariant = 'ghost',
  locale,
  formatters,
  components,
  ...props
}: CalendarProps) {
  const defaultClassNames = getDefaultClassNames()

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        'group/calendar bg-surface p-2 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(8)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent',
        className,
      )}
      captionLayout={captionLayout}
      locale={locale}
      formatters={{
        formatMonthDropdown: (date) => date.toLocaleString(locale?.code, { month: 'short' }),
        ...formatters,
      }}
      classNames={{
        root: cn('w-fit', defaultClassNames.root),
        months: cn('relative flex flex-col gap-4 md:flex-row', defaultClassNames.months),
        month: cn('flex w-full flex-col gap-4', defaultClassNames.month),
        nav: cn('absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1', defaultClassNames.nav),
        button_previous: cn(
          buttonClassName(buttonVariant, 'sm', 'size-(--cell-size) p-0 select-none aria-disabled:opacity-50'),
          defaultClassNames.button_previous,
        ),
        button_next: cn(
          buttonClassName(buttonVariant, 'sm', 'size-(--cell-size) p-0 select-none aria-disabled:opacity-50'),
          defaultClassNames.button_next,
        ),
        month_caption: cn(
          'flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)',
          defaultClassNames.month_caption,
        ),
        dropdowns: cn(
          'flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium',
          defaultClassNames.dropdowns,
        ),
        dropdown_root: cn('relative rounded-(--cell-radius)', defaultClassNames.dropdown_root),
        dropdown: cn('absolute inset-0 bg-surface opacity-0', defaultClassNames.dropdown),
        caption_label: cn(
          'font-semibold text-text-primary select-none',
          captionLayout === 'label'
            ? 'text-sm'
            : 'flex items-center gap-1 rounded-(--cell-radius) text-sm [&>svg]:size-3.5 [&>svg]:text-text-secondary',
          defaultClassNames.caption_label,
        ),
        month_grid: cn('w-full border-collapse', defaultClassNames.month_grid),
        weekdays: cn('flex', defaultClassNames.weekdays),
        weekday: cn(
          'flex-1 rounded-(--cell-radius) text-xs font-normal text-text-secondary select-none',
          defaultClassNames.weekday,
        ),
        week: cn('mt-2 flex w-full', defaultClassNames.week),
        week_number_header: cn('w-(--cell-size) select-none', defaultClassNames.week_number_header),
        week_number: cn('text-xs text-text-secondary select-none', defaultClassNames.week_number),
        day: cn(
          'group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none [&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)',
          props.showWeekNumber
            ? '[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)'
            : '[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)',
          defaultClassNames.day,
        ),
        range_start: cn(
          'relative isolate z-0 rounded-l-(--cell-radius) bg-surface-subtle after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-surface-subtle',
          defaultClassNames.range_start,
        ),
        range_middle: cn('rounded-none', defaultClassNames.range_middle),
        range_end: cn(
          'relative isolate z-0 rounded-r-(--cell-radius) bg-surface-subtle after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-surface-subtle',
          defaultClassNames.range_end,
        ),
        today: cn(
          'rounded-(--cell-radius) bg-surface-subtle text-text-primary data-[selected=true]:rounded-none',
          defaultClassNames.today,
        ),
        outside: cn('text-text-muted aria-selected:text-text-muted', defaultClassNames.outside),
        disabled: cn('text-text-muted opacity-50', defaultClassNames.disabled),
        hidden: cn('invisible', defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Root: ({ className, rootRef, ...props }) => (
          <div data-slot="calendar" ref={rootRef} className={cn(className)} {...props} />
        ),
        Chevron: ({ className, orientation = 'left', style }) => {
          const iconName: IconName =
            orientation === 'left'
              ? 'chevron-left'
              : orientation === 'right'
                ? 'chevron-right'
                : orientation === 'up'
                  ? 'chevron-up'
                  : 'chevron-down'
          return <Icon name={iconName} size={16} className={cn('size-4', className)} style={style} />
        },
        DayButton: ({ ...props }) => <CalendarDayButton locale={locale} {...props} />,
        WeekNumber: ({ children, ...props }) => (
          <td {...props}>
            <div className="flex size-(--cell-size) items-center justify-center text-center">{children}</div>
          </td>
        ),
        ...components,
      }}
      {...props}
    />
  )
}

export function CalendarDayButton({ className, day, modifiers, locale, ...props }: CalendarDayButtonProps) {
  const defaultClassNames = getDefaultClassNames()
  const ref = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="sm"
      data-day={day.date.toLocaleDateString(locale?.code)}
      data-selected-single={
        modifiers.selected && !modifiers.range_start && !modifiers.range_end && !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        'relative isolate z-10 flex aspect-square size-auto h-auto w-full min-w-(--cell-size) flex-col gap-1 rounded-(--cell-radius) border-0 p-0 leading-none font-normal group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:border-brand-500 group-data-[focused=true]/day:ring-2 group-data-[focused=true]/day:ring-brand-500/20 data-[range-end=true]:rounded-r-(--cell-radius) data-[range-end=true]:bg-brand-600 data-[range-end=true]:text-text-on-brand data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-surface-subtle data-[range-middle=true]:text-text-primary data-[range-start=true]:rounded-l-(--cell-radius) data-[range-start=true]:bg-brand-600 data-[range-start=true]:text-text-on-brand data-[selected-single=true]:bg-brand-600 data-[selected-single=true]:text-text-on-brand [&>span]:text-xs [&>span]:opacity-70',
        defaultClassNames.day,
        className,
      )}
      {...props}
    />
  )
}
