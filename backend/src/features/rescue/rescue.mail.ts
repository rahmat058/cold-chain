import { env } from '../../bootstrap/env.js'
import { sendMail, type MailMessage } from '../../shared/mail.js'

interface MailAddresses {
  from: string
  to: string
}

export interface RescueDispatchMailAllocation {
  truckNumber: string
  shipmentReference: string
  palletCount: number
}

export interface RescueDispatchMailInput {
  rescuePlanId: string
  emergencyId: string
  emergencyType: string
  affectedTruckNumber: string
  dispatcher: string
  allocations: RescueDispatchMailAllocation[]
}

const defaultAddresses = (): MailAddresses => ({
  from: env.mailFrom,
  to: env.rescueDispatchTo,
})

export const buildRescueDispatchMessage = (
  input: RescueDispatchMailInput,
  addresses: MailAddresses = defaultAddresses(),
): MailMessage => {
  const totalPallets = input.allocations.reduce((sum, allocation) => sum + allocation.palletCount, 0)
  const allocationLines = input.allocations.map(
    (allocation) => `- ${allocation.truckNumber}: ${allocation.palletCount} pallets (${allocation.shipmentReference})`,
  )
  const lines = [
    'A ColdChain Pro rescue plan has been approved and dispatched.',
    '',
    `Rescue plan ID: ${input.rescuePlanId}`,
    'Status: DISPATCHED',
    `Emergency ID: ${input.emergencyId}`,
    `Emergency type: ${input.emergencyType}`,
    `Affected truck: ${input.affectedTruckNumber}`,
    `Approved by: ${input.dispatcher}`,
    `Pallets dispatched: ${totalPallets}`,
    '',
    'Rescue allocations:',
    ...allocationLines,
  ]
  return {
    from: addresses.from,
    to: addresses.to,
    subject: `Rescue plan dispatched: ${input.affectedTruckNumber}`,
    text: lines.join('\n'),
  }
}

export const sendRescueDispatchEmail = async (input: RescueDispatchMailInput): Promise<boolean> =>
  sendMail(buildRescueDispatchMessage(input))
