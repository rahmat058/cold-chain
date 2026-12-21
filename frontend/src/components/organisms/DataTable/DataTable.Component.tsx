'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useTable, type RowData } from '@tanstack/react-table'
import {
  Button,
  Checkbox,
  Icon,
  Input,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/atoms'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/molecules'
import { cn } from '@/utils/ClassNames.Utils'
import { dataTableFeatures, getPageItems } from './DataTable.Utils'
import type { DataTableColumn, DataTableColumnMeta, DataTableProps } from './DataTable.Types'

function alignClass(align: DataTableColumnMeta['align']) {
  if (align === 'right') return 'text-right'
  if (align === 'center') return 'text-center'
  return 'text-left'
}

const skeletonWidths = ['w-28', 'w-20', 'w-24', 'w-32', 'w-16', 'w-24', 'w-20', 'w-28']

function skeletonCellWidthClass(columnId: string, columnIndex: number) {
  if (columnId === 'select') return 'mx-auto h-4 w-4 rounded'
  if (columnId === 'actions') return 'h-8 w-20'
  return `h-4 ${skeletonWidths[columnIndex % skeletonWidths.length]}`
}

function createSelectionColumn<TData extends RowData>(): DataTableColumn<TData> {
  return {
    id: 'select',
    enableSorting: false,
    enableHiding: false,
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all rows on this page"
        checked={table.getIsAllPageRowsSelected()}
        indeterminate={table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()}
        onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked === true)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label={`Select row ${row.id}`}
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onCheckedChange={(checked) => row.toggleSelected(checked === true)}
      />
    ),
    meta: {
      align: 'center',
      headerClassName: 'w-10 px-4',
      cellClassName: 'w-10 px-4',
    },
  }
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  getRowId,
  ariaLabel,
  total,
  page,
  pageSize,
  onPageChange,
  itemLabel,
  isLoading = false,
  loadingLabel,
  emptyState,
  enableRowSelection = true,
  search,
  toolbar,
  highlightRowId = null,
  minWidthClassName = 'min-w-[720px]',
}: DataTableProps<TData>) {
  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map())
  const scrolledHighlightRef = useRef<string | null>(null)

  const tableColumns = useMemo(
    () => (enableRowSelection ? [createSelectionColumn<TData>(), ...columns] : columns),
    [columns, enableRowSelection],
  )

  const table = useTable({
    features: dataTableFeatures,
    columns: tableColumns,
    data,
    getRowId,
    enableRowSelection,
    enableMultiRowSelection: true,
  })

  useEffect(() => {
    if (!highlightRowId) {
      scrolledHighlightRef.current = null
      return
    }
    if (isLoading || scrolledHighlightRef.current === highlightRowId) return

    const rowElement = rowRefs.current.get(highlightRowId)
    if (!rowElement) return

    scrolledHighlightRef.current = highlightRowId
    const prefersReducedMotion =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false
    rowElement.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' })
  }, [highlightRowId, data, isLoading])

  const rows = table.getRowModel().rows
  const headerGroups = table.getHeaderGroups()
  const hideableColumns = table.getAllLeafColumns().filter((column) => column.getCanHide())
  const selectedCount = rows.filter((row) => row.getIsSelected()).length
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)))
  const pageItems = getPageItems(page, totalPages)
  const skeletonRowCount = Math.min(Math.max(pageSize, 1), 10)
  const skeletonHeaders = headerGroups[0]?.headers ?? []
  const showEmptyState = !isLoading && rows.length === 0 && emptyState !== undefined

  return (
    <div className="space-y-3" aria-busy={isLoading || undefined}>
      {isLoading ? (
        <span role="status" aria-live="polite" className="sr-only">
          {loadingLabel ?? `Loading ${itemLabel}…`}
        </span>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {search ? (
            <Input
              aria-label={search.placeholder}
              value={search.value}
              onChange={(event) => search.onChange(event.target.value)}
              placeholder={search.placeholder}
              className="w-full bg-surface sm:max-w-sm"
            />
          ) : null}
          {toolbar}
        </div>
        {hideableColumns.length > 0 && !isLoading ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 border-border bg-surface px-3 text-xs font-medium"
                />
              }>
              <Icon name="columns" size={14} strokeWidth={2} />
              Columns
              <Icon name="chevron-down" size={14} strokeWidth={2} className="text-text-muted" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {hideableColumns.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={column.getIsVisible()}
                  onCheckedChange={(checked) => column.toggleVisibility(checked === true)}>
                  {typeof column.columnDef.header === 'string' ? column.columnDef.header : column.id}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      {showEmptyState ? (
        emptyState
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
          <Table aria-label={ariaLabel} className={minWidthClassName}>
            <TableHeader className="[&_tr]:border-border">
              {headerGroups.map((headerGroup) => (
                <TableRow key={headerGroup.id} className="border-border hover:bg-transparent">
                  {headerGroup.headers.map((header) => {
                    const meta = header.column.columnDef.meta
                    const sortDirection = header.column.getIsSorted()
                    const canSort = header.column.getCanSort() && header.column.id !== 'select'
                    const align = alignClass(meta?.align)
                    return (
                      <TableHead
                        key={header.id}
                        aria-sort={
                          sortDirection === 'asc'
                            ? 'ascending'
                            : sortDirection === 'desc'
                              ? 'descending'
                              : canSort
                                ? 'none'
                                : undefined
                        }
                        className={cn(
                          'h-11 px-4 py-2.5 text-left text-xs font-medium tracking-normal text-text-secondary normal-case',
                          align,
                          meta?.headerClassName,
                        )}>
                        {header.isPlaceholder ? null : canSort ? (
                          <Button
                            variant="ghost"
                            size="xs"
                            className={cn(
                              'h-8 justify-start gap-1.5 px-2 text-xs font-medium tracking-normal text-text-secondary normal-case hover:bg-surface-subtle hover:text-text-primary',
                              meta?.align !== 'right' && '-ml-2',
                              meta?.align === 'right' && '-mr-2 justify-end',
                            )}
                            onClick={header.column.getToggleSortingHandler()}>
                            <table.FlexRender header={header} />
                            <Icon
                              name={
                                sortDirection === 'asc'
                                  ? 'arrow-up'
                                  : sortDirection === 'desc'
                                    ? 'arrow-down'
                                    : 'arrow-up-down'
                              }
                              size={13}
                              strokeWidth={2}
                              className={sortDirection ? 'text-brand-600' : 'text-text-muted'}
                            />
                          </Button>
                        ) : (
                          <table.FlexRender header={header} />
                        )}
                      </TableHead>
                    )
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody className="divide-border text-sm">
              {isLoading
                ? Array.from({ length: skeletonRowCount }, (_, rowIndex) => (
                    <TableRow key={`skeleton-row-${rowIndex}`} className="border-border hover:bg-transparent">
                      {skeletonHeaders.map((header, columnIndex) => {
                        const meta = header.column.columnDef.meta
                        const align = meta?.align
                        return (
                          <TableCell
                            key={`skeleton-cell-${header.id}`}
                            className={cn('px-4 py-3.5', alignClass(align), meta?.cellClassName)}>
                            <Skeleton
                              className={cn(
                                skeletonCellWidthClass(header.column.id, columnIndex),
                                align === 'right' && 'ml-auto',
                                align === 'center' && 'mx-auto',
                              )}
                            />
                          </TableCell>
                        )
                      })}
                    </TableRow>
                  ))
                : rows.map((row) => {
                    const isHighlighted = highlightRowId !== null && highlightRowId === row.id
                    return (
                      <TableRow
                        key={row.id}
                        ref={(node) => {
                          if (node) {
                            rowRefs.current.set(row.id, node)
                          } else {
                            rowRefs.current.delete(row.id)
                          }
                        }}
                        data-state={row.getIsSelected() ? 'selected' : undefined}
                        data-highlighted={isHighlighted ? 'true' : undefined}
                        className={cn(
                          'border-border transition-colors hover:bg-surface-subtle/70 data-[state=selected]:bg-brand-50/70 motion-reduce:transition-none',
                          isHighlighted && 'bg-brand-50/80 ring-1 ring-brand-200 ring-inset hover:bg-brand-50/80',
                        )}>
                        {row.getVisibleCells().map((cell) => (
                          <TableCell
                            key={cell.id}
                            className={cn(
                              'px-4 py-3.5',
                              alignClass(cell.column.columnDef.meta?.align),
                              cell.column.columnDef.meta?.cellClassName,
                            )}>
                            <table.FlexRender cell={cell} />
                          </TableCell>
                        ))}
                      </TableRow>
                    )
                  })}
            </TableBody>
          </Table>
        </div>
      )}

      {showEmptyState ? null : isLoading ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-4 w-40" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-8" />
            <Skeleton className="h-8 w-8" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
            <span>
              Page {page} of {totalPages}
            </span>
            <span aria-hidden>·</span>
            <span>
              {total} {itemLabel}
            </span>
            {enableRowSelection ? (
              <>
                <span aria-hidden>·</span>
                <span>
                  {selectedCount} of {rows.length} row(s) selected.
                </span>
              </>
            ) : null}
          </div>
          <Pagination className="mx-0 w-auto">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  disabled={page <= 1}
                  onClick={(event) => {
                    event.preventDefault()
                    if (page > 1) onPageChange(page - 1)
                  }}
                />
              </PaginationItem>
              {pageItems.map((item, index) => (
                <PaginationItem key={item === 'ellipsis' ? `ellipsis-${index}` : item}>
                  {item === 'ellipsis' ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      href="#"
                      size="icon-sm"
                      isActive={item === page}
                      onClick={(event) => {
                        event.preventDefault()
                        if (item !== page) onPageChange(item)
                      }}>
                      {item}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  href="#"
                  disabled={page >= totalPages}
                  onClick={(event) => {
                    event.preventDefault()
                    if (page < totalPages) onPageChange(page + 1)
                  }}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  )
}
