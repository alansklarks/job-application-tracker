const MS_PER_DAY = 86_400_000

export function toISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function todayISO(): string {
  return toISODate(new Date())
}

/** Parse a `YYYY-MM-DD` date (and optional `HH:MM`) as local time. */
export function parseDateTime(date: string, time = '00:00'): Date {
  const [year, month, day] = date.split('-').map(Number)
  const [hours, minutes] = (time || '00:00').split(':').map(Number)
  return new Date(
    year || 1970,
    (month || 1) - 1,
    day || 1,
    hours || 0,
    minutes || 0,
  )
}

export function formatDate(
  date: string,
  options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  },
): string {
  return parseDateTime(date).toLocaleDateString(undefined, options)
}

export function formatDateShort(date: string): string {
  return formatDate(date, { month: 'short', day: 'numeric' })
}

export function formatTime(time: string): string {
  if (!time) return ''
  const parsed = parseDateTime(todayISO(), time)
  return parsed.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatDateTimeShort(date: string, time: string): string {
  return time
    ? `${formatDateShort(date)} · ${formatTime(time)}`
    : formatDateShort(date)
}

export function formatDayMonth(date: string): { month: string; day: string } {
  const parsed = parseDateTime(date)
  return {
    month: parsed
      .toLocaleDateString(undefined, { month: 'short' })
      .toUpperCase(),
    day: String(parsed.getDate()).padStart(2, '0'),
  }
}

export function relativeDayLabel(date: string): string {
  const target = parseDateTime(date)
  const today = parseDateTime(todayISO())
  const diff = Math.round((target.getTime() - today.getTime()) / MS_PER_DAY)

  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  if (diff > 1 && diff <= 30) return `In ${diff} days`
  if (diff < -1 && diff >= -30) return `${Math.abs(diff)} days ago`
  return formatDateShort(date)
}

export function formatRange(startDate: string, endDate: string): string {
  return `${formatDateShort(startDate)} – ${formatDateShort(endDate)}`
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function initials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (words.length === 0) return '??'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
}

export function uid(prefix = 'id'): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36)
  return `${prefix}-${random}`
}

export function shiftISODate(days: number): string {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

export function shiftISOStamp(days: number, hour = 10): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(hour, 0, 0, 0)
  return date.toISOString()
}
