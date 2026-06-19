import { Form, useFetcher, useSearchParams } from 'react-router'
import type { Route } from './+types/home'
import { prisma } from '~/lib/prisma.server'
import { getSession } from '~/lib/auth.server'
import { LANES, START_HOURS, isValidSlot } from '~/lib/constants'
import { formatDate, formatHour, formatSlot, isValidDate, todayISO } from '~/lib/format'

export function meta(_: Route.MetaArgs) {
  return [
    { title: 'Community Pool — Lane Booking' },
    { name: 'description', content: 'Book a swimming lane at the community pool.' },
  ]
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url)
  const dateParam = url.searchParams.get('date')
  const date = isValidDate(dateParam) ? dateParam : todayISO()

  const session = await getSession(request)

  const bookings = await prisma.booking.findMany({
    where: { date },
    select: { hour: true, lane: true, name: true, userId: true },
  })

  return {
    date,
    user: session?.user ?? null,
    bookings,
  }
}

export async function action({ request }: Route.ActionArgs) {
  const session = await getSession(request)
  const user = session?.user
  if (!user?.id) {
    return { error: 'Please sign in to manage bookings.' }
  }

  const form = await request.formData()
  const intent = String(form.get('intent'))
  const date = String(form.get('date'))
  const hour = Number(form.get('hour'))
  const lane = Number(form.get('lane'))

  if (!isValidDate(date) || !isValidSlot(hour, lane)) {
    return { error: 'Invalid slot.' }
  }

  if (intent === 'book') {
    try {
      await prisma.booking.create({
        data: {
          date,
          hour,
          lane,
          userId: user.id,
          name: user.name ?? user.email ?? 'Swimmer',
        },
      })
    } catch {
      // Unique constraint — someone took the slot first.
      return { error: 'That slot was just booked by someone else.' }
    }
    return { ok: true }
  }

  if (intent === 'cancel') {
    // Only the owner can cancel their own booking.
    await prisma.booking.deleteMany({
      where: { date, hour, lane, userId: user.id },
    })
    return { ok: true }
  }

  return { error: 'Unknown action.' }
}

type Booking = Route.ComponentProps['loaderData']['bookings'][number]

export default function Home({ loaderData }: Route.ComponentProps) {
  const { date, user, bookings } = loaderData
  const [, setSearchParams] = useSearchParams()

  const byKey = new Map<string, Booking>(
    bookings.map((b) => [`${b.hour}-${b.lane}`, b]),
  )

  const totalSlots = START_HOURS.length * LANES.length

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
              <span className="who">
                {user.image ? (
                  <img className="avatar" src={user.image} alt="" />
                ) : null}
                {user.name ?? user.email}
              </span>
              <a className="btn" href="/auth/signout">
                Sign out
              </a>
            </>
          ) : (
            <a className="btn primary" href="/auth/signin">
              Sign in with GitHub
            </a>
          )}
        </div>
      </header>

      <div className="controls">
        <Form method="get" className="date-field">
          <label htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            name="date"
            value={date}
            onChange={(e) =>
              setSearchParams(
                { date: e.target.value || todayISO() },
                { preventScrollReset: true },
              )
            }
          />
          <noscript>
            <button type="submit">Go</button>
          </noscript>
        </Form>
        <div className="day-summary">
          <strong>{formatDate(date)}</strong>
          <span>
            {bookings.length} / {totalSlots} slots booked
          </span>
        </div>
      </div>

      {!user ? (
        <p className="notice">Sign in with GitHub to book a lane.</p>
      ) : null}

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
                {LANES.map((lane) => (
                  <td key={lane} className="cell">
                    <SlotCell
                      date={date}
                      hour={hour}
                      lane={lane}
                      booking={byKey.get(`${hour}-${lane}`) ?? null}
                      currentUserId={user?.id ?? null}
                      signedIn={Boolean(user)}
                    />
                  </td>
                ))}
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
  date,
  hour,
  lane,
  booking,
  currentUserId,
  signedIn,
}: {
  date: string
  hour: number
  lane: number
  booking: Booking | null
  currentUserId: string | null
  signedIn: boolean
}) {
  const fetcher = useFetcher<typeof action>()
  const busy = fetcher.state !== 'idle'
  const mine = booking != null && booking.userId === currentUserId

  if (!booking) {
    return (
      <fetcher.Form method="post">
        <input type="hidden" name="date" value={date} />
        <input type="hidden" name="hour" value={hour} />
        <input type="hidden" name="lane" value={lane} />
        <button
          type="submit"
          name="intent"
          value="book"
          className="slot open"
          disabled={!signedIn || busy}
          title={signedIn ? 'Click to book' : 'Sign in to book'}
        >
          {busy ? '…' : 'Book'}
        </button>
      </fetcher.Form>
    )
  }

  return (
    <fetcher.Form method="post">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="hour" value={hour} />
      <input type="hidden" name="lane" value={lane} />
      <button
        type="submit"
        name="intent"
        value="cancel"
        className={`slot ${mine ? 'mine' : 'theirs'}`}
        disabled={!mine || busy}
        title={
          mine
            ? 'Click to cancel your booking'
            : `Booked by ${booking.name}`
        }
      >
        {busy ? '…' : booking.name}
      </button>
    </fetcher.Form>
  )
}
