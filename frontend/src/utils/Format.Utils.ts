export function formatTemperatureRange(minTemp: number, maxTemp: number): string {
  if (minTemp === maxTemp) return `${minTemp}°C`
  return `${minTemp} to ${maxTemp}°C`
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatEta(iso: string | null): string {
  if (!iso) return '—'
  const target = new Date(iso)
  if (Number.isNaN(target.getTime())) return '—'
  const diffMs = target.getTime() - Date.now()
  if (diffMs <= 0) return 'Overdue'
  const totalMinutes = Math.floor(diffMs / 60000)
  const days = Math.floor(totalMinutes / (60 * 24))
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60)
  const minutes = totalMinutes % 60
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

export function formatShortId(value: string): string {
  return value.length > 8 ? value.slice(0, 8) : value
}
