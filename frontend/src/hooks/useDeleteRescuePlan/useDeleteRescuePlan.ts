import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { notifySuccess } from '@/components/molecules'
import { deletePlan } from '@/services/rescue'

export interface RescuePlanDeleteTarget {
  rescuePlanId: string
  label: string
}

export function useDeleteRescuePlan() {
  const queryClient = useQueryClient()
  const [deleteTarget, setDeleteTarget] = useState<RescuePlanDeleteTarget | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const invalidateRescuePlanQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ['rescue-plans'] })
    void queryClient.invalidateQueries({ queryKey: ['emergencies'] })
    void queryClient.invalidateQueries({ queryKey: ['emergency'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    void queryClient.invalidateQueries({ queryKey: ['alerts'] })
    void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
    void queryClient.invalidateQueries({ queryKey: ['trucks'] })
    void queryClient.invalidateQueries({ queryKey: ['bookings'] })
  }

  const deleteMutation = useMutation({
    mutationFn: (target: RescuePlanDeleteTarget) => deletePlan(target.rescuePlanId),
    onSuccess: (_result, target) => {
      setDeleteTarget(null)
      setDeleteError(null)
      notifySuccess('Rescue plan deleted', `Rescue plan ${target.label} was deleted.`)
      invalidateRescuePlanQueries()
    },
    onError: (mutationFailure) => {
      setDeleteError(mutationFailure instanceof Error ? mutationFailure.message : 'Unable to delete rescue plan.')
      invalidateRescuePlanQueries()
    },
  })

  const requestDelete = (target: RescuePlanDeleteTarget) => {
    setDeleteError(null)
    setDeleteTarget(target)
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
    deleteTarget,
    requestDelete,
    dismissDelete,
    confirmDelete,
    isDeleting: deleteMutation.isPending,
    deleteError,
  }
}
