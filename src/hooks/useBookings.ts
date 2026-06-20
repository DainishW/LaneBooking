import { useCallback, useEffect, useState } from 'react'
import {
  createBooking,
  deleteBooking,
  fetchBookings,
  type Booking,
} from '../lib/api'

// Loads the bookings for a given date from the API and exposes book/cancel
// actions. Re-fetches whenever the date changes or after a mutation.
export function useBookings(date: string) {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError(null)
    try {
      const next = await fetchBookings(date)
      if (!signal?.aborted) setBookings(next)
    } catch (err) {
      if (!signal?.aborted) {
        setError(err instanceof Error ? err.message : 'Failed to load bookings.')
      }
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [date])

  useEffect(() => {
    const controller = new AbortController()
    reload(controller.signal)
    return () => controller.abort()
  }, [reload])

  const book = useCallback(
    async (hour: number, lane: number) => {
      await createBooking(date, hour, lane)
      await reload()
    },
    [date, reload],
  )

  const cancel = useCallback(
    async (hour: number, lane: number) => {
      await deleteBooking(date, hour, lane)
      await reload()
    },
    [date, reload],
  )

  return { bookings, loading, error, book, cancel, reload }
}
