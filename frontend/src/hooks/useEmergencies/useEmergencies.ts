import { useState } from 'react'
import { notifySuccess, notifyWarning } from '@/components/molecules'
import { useFormModal } from '@/hooks/useFormModal'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createEmergency,
  deleteEmergency,
  listEmergencies,
  updateEmergency,
  type CreateEmergencyPayload,
  type Emergency,
  type EmergencyStatus,
  type EmergencyType,
  type Severity,
  type UpdateEmergencyPayload,
} from '@/services/emergencies'
import { listTrucks } from '@/services/trucks'

export const EMERGENCIES_PAGE_LIMIT = 10

type EmergencyFormMode = 'create' | 'edit'
type EmergencyFormPayload = CreateEmergencyPayload | UpdateEmergencyPayload

const emergencyTypeLabels: Record<EmergencyType, string> = {
  COOLING_FAILURE: 'Cooling failure',
  TEMPERATURE_BREACH: 'Temperature breach',
  BREAKDOWN: 'Breakdown',
  DELAY: 'Delay',
}

const severityLabels: Record<Severity, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
}

interface SaveEmergencyVariables {
  mode: EmergencyFormMode
  emergencyId?: string
  idempotencyKey: string
  payload: EmergencyFormPayload
}

export function useEmergencies() {
  const queryClient = useQueryClient()
  const formModal = useFormModal()
  const [statusFilter, setStatusFilter] = useState<EmergencyStatus | ''>('')
  const [severityFilter, setSeverityFilter] = useState<Severity | ''>('')
  const [typeFilter, setTypeFilter] = useState<EmergencyType | ''>('')
  const [page, setPage] = useState(1)
  const [formMode, setFormMode] = useState<EmergencyFormMode | null>(null)
  const [editingEmergency, setEditingEmergency] = useState<Emergency | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Emergency | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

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

  const mutation = useMutation({
    mutationFn: (variables: SaveEmergencyVariables) =>
      variables.mode === 'create'
        ? createEmergency(variables.payload as CreateEmergencyPayload, variables.idempotencyKey)
        : updateEmergency(variables.emergencyId as string, variables.payload as UpdateEmergencyPayload),
    onSuccess: (emergency, variables) => {
      setFormMode(null)
      setEditingEmergency(null)
      formModal.close()
      if (variables.mode === 'create') {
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
      } else {
        notifySuccess('Emergency updated', `${emergency.truckNumber} was updated successfully.`)
      }
      void queryClient.invalidateQueries({ queryKey: ['emergencies'] })
      void queryClient.invalidateQueries({ queryKey: ['emergency', emergency.id] })
      void queryClient.invalidateQueries({ queryKey: ['rescue-plans'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['trucks'] })
      void queryClient.invalidateQueries({ queryKey: ['alerts'] })
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
    },
  })

  const invalidateEmergencyDeletionQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ['emergencies'] })
    void queryClient.invalidateQueries({ queryKey: ['emergency'] })
    void queryClient.invalidateQueries({ queryKey: ['rescue-plans'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    void queryClient.invalidateQueries({ queryKey: ['alerts'] })
    void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
  }

  const deleteMutation = useMutation({
    mutationFn: (emergency: Emergency) => deleteEmergency(emergency.id),
    onSuccess: (_result, emergency) => {
      setDeleteTarget(null)
      setDeleteError(null)
      notifySuccess('Emergency deleted', `Emergency for ${emergency.truckNumber} was deleted.`)
      invalidateEmergencyDeletionQueries()
    },
    onError: (mutationFailure) => {
      setDeleteError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to delete emergency.')
      invalidateEmergencyDeletionQueries()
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
    mutation.reset()
    setEditingEmergency(null)
    setFormMode('create')
    formModal.open()
  }

  const openEdit = (emergency: Emergency) => {
    mutation.reset()
    setEditingEmergency(emergency)
    setFormMode('edit')
    formModal.open()
  }

  const closeForm = () => {
    setFormMode(null)
    setEditingEmergency(null)
    mutation.reset()
    formModal.close()
  }

  const submitEmergency = (payload: EmergencyFormPayload, idempotencyKey: string) => {
    if (formMode === 'edit' && editingEmergency) {
      mutation.mutate({ mode: 'edit', emergencyId: editingEmergency.id, idempotencyKey, payload })
      return
    }
    mutation.mutate({ mode: 'create', idempotencyKey, payload })
  }

  const requestDelete = (emergency: Emergency) => {
    setDeleteError(null)
    setDeleteTarget(emergency)
  }

  const dismissDelete = () => {
    if (deleteMutation.isPending) return
    setDeleteTarget(null)
    setDeleteError(null)
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    deleteMutation.mutate(deleteTarget)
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
    formMode,
    editingEmergency,
    isSaving: mutation.isPending,
    mutationError: mutation.isError
      ? mutation.error instanceof Error
        ? mutation.error.message
        : 'Unable to save emergency.'
      : null,
    openForm,
    openEdit,
    closeForm,
    submitEmergency,
    deleteTarget,
    requestDelete,
    dismissDelete,
    confirmDelete,
    isDeleting: deleteMutation.isPending,
    deleteError,
  }
}
