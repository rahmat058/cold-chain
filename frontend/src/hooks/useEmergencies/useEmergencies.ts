import { useState } from 'react'
import { notifyWarning } from '@/components/molecules'
import { useFormModal } from '@/hooks/useFormModal'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createEmergency,
  listEmergencies,
  type EmergencyStatus,
  type EmergencyType,
  type Severity,
} from '@/services/emergencies'
import { listTrucks } from '@/services/trucks'

export const EMERGENCIES_PAGE_LIMIT = 10

const emergencyTypeLabels: Record<EmergencyType, string> = {
  COOLING_FAILURE: 'Cooling failure',
  TEMPERATURE_BREACH: 'Temperature breach',
}

const severityLabels: Record<Severity, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
}

export function useEmergencies() {
  const queryClient = useQueryClient()
  const formModal = useFormModal()
  const [statusFilter, setStatusFilter] = useState<EmergencyStatus | ''>('')
  const [severityFilter, setSeverityFilter] = useState<Severity | ''>('')
  const [typeFilter, setTypeFilter] = useState<EmergencyType | ''>('')
  const [page, setPage] = useState(1)
  const [mutationError, setMutationError] = useState<string | null>(null)

  const query = {
    status: statusFilter === '' ? undefined : statusFilter,
    severity: severityFilter === '' ? undefined : severityFilter,
    type: typeFilter === '' ? undefined : typeFilter,
    page,
    limit: EMERGENCIES_PAGE_LIMIT,
  }

  const emergenciesQuery = useQuery({
    queryKey: ['emergencies', query],
    queryFn: () => listEmergencies(query),
    retry: false,
  })

  const trucksQuery = useQuery({
    queryKey: ['trucks', 'all'],
    queryFn: () => listTrucks({ limit: 100 }),
    retry: false,
  })

  const createMutation = useMutation({
    mutationFn: (variables: Parameters<typeof createEmergency>[0]) => createEmergency(variables),
    onSuccess: (emergency) => {
      setMutationError(null)
      formModal.resetForm()
      formModal.close()
      setPage(1)
      const affectedCount = emergency.affectedShipments.length
      const shipmentLabel = affectedCount === 1 ? 'shipment' : 'shipments'
      const shipmentSummary = emergency.affectedShipments
        .map((shipment) => `${shipment.shipmentReference}: ${shipment.affectedPallets} pallets`)
        .join(', ')
      notifyWarning(
        `Emergency reported for ${emergency.truckNumber}`,
        `${emergencyTypeLabels[emergency.type]} · ${severityLabels[emergency.severity]} severity · ${affectedCount} affected ${shipmentLabel}${shipmentSummary ? ` — ${shipmentSummary}` : ''}.`,
      )
      void queryClient.invalidateQueries({ queryKey: ['emergencies'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['trucks'] })
      void queryClient.invalidateQueries({ queryKey: ['alerts'] })
    },
    onError: (mutationFailure) => {
      setMutationError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to create emergency.')
    },
  })

  const updateStatusFilter = (value: EmergencyStatus | '') => {
    setStatusFilter(value)
    setPage(1)
  }

  const updateSeverityFilter = (value: Severity | '') => {
    setSeverityFilter(value)
    setPage(1)
  }

  const updateTypeFilter = (value: EmergencyType | '') => {
    setTypeFilter(value)
    setPage(1)
  }

  const openForm = () => {
    setMutationError(null)
    formModal.open()
  }

  const closeForm = () => {
    formModal.close()
    createMutation.reset()
    setMutationError(null)
  }

  const submitEmergency = (payload: Parameters<typeof createEmergency>[0]) => {
    setMutationError(null)
    createMutation.mutate(payload)
  }

  return {
    statusFilter,
    severityFilter,
    typeFilter,
    page,
    setPage,
    updateStatusFilter,
    updateSeverityFilter,
    updateTypeFilter,
    data: emergenciesQuery.data,
    isPending: emergenciesQuery.isPending,
    isError: emergenciesQuery.isError,
    error: emergenciesQuery.error,
    refetch: emergenciesQuery.refetch,
    isFetching: emergenciesQuery.isFetching,
    trucks: trucksQuery.data?.data ?? [],
    isFormOpen: formModal.isOpen,
    formVersion: formModal.formVersion,
    isCreating: createMutation.isPending,
    mutationError,
    openForm,
    closeForm,
    submitEmergency,
  }
}
