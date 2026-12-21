import type { ReactNode } from 'react'
import type { ColumnDef, RowData } from '@tanstack/react-table'
import type { dataTableFeatures } from './DataTable.Utils'

export type DataTableFeatures = typeof dataTableFeatures

export interface DataTableColumnMeta {
  align?: 'left' | 'center' | 'right'
  headerClassName?: string
  cellClassName?: string
}

export type DataTableColumn<TData extends RowData> = ColumnDef<DataTableFeatures, TData, unknown>

export interface DataTableSearchConfig {
  value: string
  onChange: (value: string) => void
  placeholder: string
}

export interface DataTableProps<TData extends RowData> {
  columns: DataTableColumn<TData>[]
  data: TData[]
  getRowId: (row: TData) => string
  ariaLabel: string
  total: number
  page: number
  pageSize: number
  onPageChange: (page: number) => void
  itemLabel: string
  isLoading?: boolean
  loadingLabel?: string
  emptyState?: ReactNode
  enableRowSelection?: boolean
  search?: DataTableSearchConfig
  toolbar?: ReactNode
  highlightRowId?: string | null
  minWidthClassName?: string
}
