import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DataTable } from './DataTable.Component'
import type { DataTableColumn } from './DataTable.Types'

interface SampleRow {
  id: string
  name: string
  status: string
}

const columns: DataTableColumn<SampleRow>[] = [
  {
    id: 'name',
    accessorFn: (row) => row.name,
    header: 'Name',
    cell: ({ row }) => row.original.name,
  },
  {
    id: 'status',
    accessorFn: (row) => row.status,
    header: 'Status',
    cell: ({ row }) => row.original.status,
  },
]

const rows: SampleRow[] = [
  { id: '1', name: 'Beta', status: 'Held' },
  { id: '2', name: 'Alpha', status: 'Ready' },
]

describe('DataTable', () => {
  it('renders rows and sorts from a column header', async () => {
    render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        ariaLabel="Sample table"
        total={2}
        page={1}
        pageSize={10}
        onPageChange={vi.fn()}
        itemLabel="rows"
      />,
    )

    expect(screen.getByRole('table', { name: 'Sample table' })).toBeInTheDocument()
    expect(screen.getAllByText(/Alpha|Beta/).map((node) => node.textContent)).toEqual(['Beta', 'Alpha'])

    await userEvent.click(screen.getByRole('button', { name: 'Name' }))

    expect(screen.getAllByText(/Alpha|Beta/).map((node) => node.textContent)).toEqual(['Alpha', 'Beta'])
  })

  it('left-aligns header labels and right-aligns only the actions header', () => {
    const columnsWithActions: DataTableColumn<SampleRow>[] = [
      ...columns,
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        meta: { align: 'right', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: () => 'Edit',
      },
    ]

    render(
      <DataTable
        columns={columnsWithActions}
        data={rows}
        getRowId={(row) => row.id}
        ariaLabel="Sample table"
        total={2}
        page={1}
        pageSize={10}
        onPageChange={vi.fn()}
        itemLabel="rows"
      />,
    )

    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveClass('text-left')
    expect(screen.getByRole('columnheader', { name: 'Status' })).toHaveClass('text-left')
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toHaveClass('text-right')
  })

  it('selects rows and reports the selection count', async () => {
    render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        ariaLabel="Sample table"
        total={2}
        page={1}
        pageSize={10}
        onPageChange={vi.fn()}
        itemLabel="rows"
      />,
    )

    expect(screen.getByText('0 of 2 row(s) selected.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }))
    expect(screen.getByText('1 of 2 row(s) selected.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all rows on this page' }))
    expect(screen.getByText('2 of 2 row(s) selected.')).toBeInTheDocument()
  })

  it('hides a column from the Columns menu', async () => {
    render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        ariaLabel="Sample table"
        total={2}
        page={1}
        pageSize={10}
        onPageChange={vi.fn()}
        itemLabel="rows"
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Columns' }))
    const menu = await screen.findByRole('menu')
    await userEvent.click(within(menu).getByRole('menuitemcheckbox', { name: 'Status' }))

    expect(screen.queryByRole('columnheader', { name: 'Status' })).not.toBeInTheDocument()
  })

  it('renders skeleton rows matching the table while loading', () => {
    const { container } = render(
      <DataTable
        columns={columns}
        data={[]}
        isLoading
        loadingLabel="Loading rows…"
        getRowId={(row) => row.id}
        ariaLabel="Sample table"
        total={0}
        page={1}
        pageSize={3}
        onPageChange={vi.fn()}
        itemLabel="rows"
      />,
    )

    expect(screen.getByRole('table', { name: 'Sample table' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Loading rows…')
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3)
    expect(container.querySelectorAll('tbody [data-slot="skeleton"]')).toHaveLength(9)
  })

  it('renders the empty state while keeping the toolbar visible', () => {
    render(
      <DataTable
        columns={columns}
        data={[]}
        emptyState={<p>Nothing found</p>}
        getRowId={(row) => row.id}
        ariaLabel="Sample table"
        total={0}
        page={1}
        pageSize={10}
        onPageChange={vi.fn()}
        itemLabel="rows"
        search={{ value: '', onChange: vi.fn(), placeholder: 'Search rows' }}
      />,
    )

    expect(screen.getByText('Nothing found')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Search rows')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('drives server pagination through the pagination controls', async () => {
    const onPageChange = vi.fn()
    render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        ariaLabel="Sample table"
        total={25}
        page={1}
        pageSize={10}
        onPageChange={onPageChange}
        itemLabel="rows"
      />,
    )

    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to previous page' })).toHaveAttribute('aria-disabled', 'true')

    await userEvent.click(screen.getByRole('link', { name: 'Go to next page' }))
    await userEvent.click(screen.getByRole('link', { name: '2' }))

    expect(onPageChange).toHaveBeenNthCalledWith(1, 2)
    expect(onPageChange).toHaveBeenNthCalledWith(2, 2)
  })

  it('marks the highlighted row and scrolls it into view once', () => {
    const scrollSpy = vi.spyOn(Element.prototype, 'scrollIntoView')
    const { container, rerender } = render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        ariaLabel="Sample table"
        total={2}
        page={1}
        pageSize={10}
        onPageChange={vi.fn()}
        itemLabel="rows"
        highlightRowId="2"
      />,
    )

    const highlighted = container.querySelectorAll('tbody tr[data-highlighted="true"]')
    expect(highlighted).toHaveLength(1)
    expect(highlighted[0]).toHaveTextContent('Alpha')
    expect(scrollSpy).toHaveBeenCalledTimes(1)
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' })

    rerender(
      <DataTable
        columns={columns}
        data={[...rows]}
        getRowId={(row) => row.id}
        ariaLabel="Sample table"
        total={2}
        page={1}
        pageSize={10}
        onPageChange={vi.fn()}
        itemLabel="rows"
        highlightRowId="2"
      />,
    )

    expect(container.querySelectorAll('tbody tr[data-highlighted="true"]')).toHaveLength(1)
    expect(scrollSpy).toHaveBeenCalledTimes(1)
    scrollSpy.mockRestore()
  })
})
