import { useEffect, useMemo, useState } from 'react'
import { AuthPanel } from './components/AuthPanel'
import { useBookings } from './hooks/useBookings'
import { LANES, SLOTS_PER_DAY, START_HOURS } from './lib/pool'
import { formatDate, formatHour, formatSlot, isValidDate, todayISO } from './lib/format'
import {
  fetchSession,
  signOut as apiSignOut,
  type Booking,
  type SessionUser,
} from './lib/api'
import './App.css'

export default function App() {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [date, setDate] = useState<string>(() => todayISO())

  const today = todayISO()
  const { bookings, loading, error, book, cancel } = useBookings(date)

  useEffect(() => {
    fetchSession()
      .then(setUser)
      .finally(() => setSessionLoading(false))
  }, [])

  // Index this day's bookings by "hour-lane" for O(1) cell lookups.
  const byKey = useMemo(() => {
    const map = new Map<string, Booking>()
    for (const b of bookings) map.set(`${b.hour}-${b.lane}`, b)
    return map
  }, [bookings])

  async function handleSignOut() {
    await apiSignOut()
    setUser(null)
  }

  function handleDate(value: string) {
    setDate(isValidDate(value) ? value : today)
  }

  return (
    <main className="app">
      <header className="header">
        <div>
          <h1>🏊 Community Pool — Lane Booking</h1>
          <p className="subtitle">8 lanes · 6 AM–8 PM · one-hour bookings</p>
        </div>
        <div className="auth">
          {user ? (
            <>
              <span className="who">{user.name ?? user.email}</span>
              <button className="btn" type="button" onClick={handleSignOut}>
                Sign out
              </button>
            </>
          ) : null}
        </div>
      </header>

      <div className="controls">
        <label className="field">
          <span>Date</span>
          <input
            type="date"
            value={date}
            min={today}
            onChange={(e) => handleDate(e.target.value)}
          />
        </label>

        <div className="day-summary">
          <strong>{formatDate(date)}</strong>
          <span>
            {byKey.size} / {SLOTS_PER_DAY} slots booked
            {loading ? ' · loading…' : ''}
          </span>
        </div>
      </div>

      {!sessionLoading && !user ? (
        <AuthPanel onSignedIn={setUser} />
      ) : null}

      {error ? <p className="notice error">{error}</p> : null}

      <div className="grid-wrap">
        <table className="grid">
          <thead>
            <tr>
              <th className="corner">Time</th>
              {LANES.map((lane) => (
                <th key={lane}>Lane {lane}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {START_HOURS.map((hour) => (
              <tr key={hour}>
                <th className="time-label" scope="row">
                  <span className="time-range">{formatSlot(hour)}</span>
                  <span className="time-short">{formatHour(hour)}</span>
                </th>
                {LANES.map((lane) => {
                  const booking = byKey.get(`${hour}-${lane}`) ?? null
                  return (
                    <td key={lane} className="cell">
                      <SlotCell
                        booking={booking}
                        currentUserId={user?.id ?? null}
                        signedIn={Boolean(user)}
                        onBook={() => book(hour, lane)}
                        onCancel={() => cancel(hour, lane)}
                      />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <footer className="footer">
        <span className="legend">
          <span className="swatch open" /> Open
          <span className="swatch mine" /> Your booking
          <span className="swatch theirs" /> Booked
        </span>
        <span>Bookings are stored in Neon (PostgreSQL) via Prisma.</span>
      </footer>
    </main>
  )
}

function SlotCell({
  booking,
  currentUserId,
  signedIn,
  onBook,
  onCancel,
}: {
  booking: Booking | null
  currentUserId: string | null
  signedIn: boolean
  onBook: () => Promise<void>
  onCancel: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const mine = booking != null && booking.userId === currentUserId

  async function run(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
    } finally {
      setBusy(false)
    }
  }

  if (!booking) {
    return (
      <button
        type="button"
        className="slot open"
        disabled={!signedIn || busy}
        onClick={() => run(onBook)}
        title={signedIn ? 'Click to book' : 'Sign in to book'}
      >
        {busy ? '…' : 'Book'}
      </button>
    )
  }

  return (
    <button
      type="button"
      className={`slot ${mine ? 'mine' : 'theirs'}`}
      disabled={!mine || busy}
      onClick={() => run(onCancel)}
      title={mine ? 'Click to cancel your booking' : `Booked by ${booking.name}`}
    >
      {busy ? '…' : booking.name}
    </button>
  )
}
