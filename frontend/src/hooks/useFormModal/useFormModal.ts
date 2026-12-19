import { useCallback, useState } from 'react'

export function useFormModal() {
  const [isOpen, setIsOpen] = useState(false)
  const [formVersion, setFormVersion] = useState(0)

  const open = useCallback(() => {
    setFormVersion((version) => version + 1)
    setIsOpen(true)
  }, [])

  const close = useCallback(() => {
    setIsOpen(false)
  }, [])

  const resetForm = useCallback(() => {
    setFormVersion((version) => version + 1)
  }, [])

  return { isOpen, formVersion, open, close, resetForm }
}
