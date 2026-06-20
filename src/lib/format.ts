// Formats an hour (0-23) as a 12-hour clock label, e.g. 6 -> "6 AM", 13 -> "1 PM".
export function formatHour(hour: number): string {
  const period = hour < 12 ? 'AM' : 'PM'
  const display = hour % 12 === 0 ? 12 : hour % 12
  return `${display} ${period}`
}

// Formats a one-hour slot, e.g. 6 -> "6 AM – 7 AM".
export function formatSlot(hour: number): string {
  return `${formatHour(hour)} – ${formatHour(hour + 1)}`
}

// Formats an ISO date (YYYY-MM-DD) as a friendly label, e.g. "Fri, Jun 19, 2026".
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

// Returns today's date as a YYYY-MM-DD string in the browser's local timezone.
export function todayISO(): string {
  const now = new Date()
  const offsetMs = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10)
}

// Validates a YYYY-MM-DD string.
export function isValidDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
}
