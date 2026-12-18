import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from './Table.Component'

describe('Table', () => {
  it('renders semantic table primitives with design-system classes', () => {
    render(
      <Table containerClassName="custom-scroll" className="min-w-[480px]" aria-label="Fleet">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Truck</TableHead>
            <TableHead className="pr-0 text-right">Capacity</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-semibold text-text-primary">TRUCK-001</TableCell>
            <TableCell className="pr-0 text-right text-slate-600">8/10</TableCell>
          </TableRow>
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell>Total</TableCell>
            <TableCell className="pr-0 text-right">8/10</TableCell>
          </TableRow>
        </TableFooter>
        <TableCaption>Derived fleet capacity</TableCaption>
      </Table>,
    )

    const table = screen.getByRole('table', { name: 'Fleet' })
    expect(table).toHaveClass('min-w-[480px]')
    expect(table.parentElement).toHaveClass('custom-scroll')
    expect(screen.getByRole('columnheader', { name: 'Truck' })).toHaveClass('text-2xs')
    expect(screen.getByRole('columnheader', { name: 'Truck' })).toHaveClass('text-slate-400')
    expect(screen.getByRole('cell', { name: 'TRUCK-001' })).toHaveClass('py-3.5')
    expect(screen.getByText('Derived fleet capacity')).toBeInTheDocument()
    expect(screen.getByText('Total')).toBeInTheDocument()
  })
})
