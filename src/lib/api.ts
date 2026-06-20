// Client for the Express + Auth.js backend. All requests include cookies so the
// Auth.js session travels with them.

export type Booking = {
  hour: number
  lane: number
  name: string
  userId: string
}

export type SessionUser = {
  id: string
  name?: string | null
  email?: string | null
}

async function jsonOrThrow(res: Response): Promise<unknown> {
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    const message =
      (data as { error?: string } | null)?.error ?? `Request failed (${res.status})`
    throw new Error(message)
  }
  return data
}

// ----- Session -----

export async function fetchSession(): Promise<SessionUser | null> {
  const res = await fetch('/auth/session', { credentials: 'include' })
  if (!res.ok) return null
  const data = (await res.json().catch(() => null)) as
    | { user?: SessionUser }
    | null
  return data?.user?.id ? data.user : null
}

async function getCsrfToken(): Promise<string> {
  const res = await fetch('/auth/csrf', { credentials: 'include' })
  const data = (await res.json()) as { csrfToken: string }
  return data.csrfToken
}

// Signs in via the Auth.js Credentials provider (CSRF token + form post).
// Returns the signed-in user, or throws on bad credentials.
export async function signIn(
  email: string,
  password: string,
): Promise<SessionUser> {
  const csrfToken = await getCsrfToken()
  const body = new URLSearchParams({
    email,
    password,
    csrfToken,
    callbackUrl: window.location.origin,
    json: 'true',
  })
  await fetch('/auth/callback/credentials', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    credentials: 'include',
  })
  // Auth.js doesn't return a clear success flag for credentials, so confirm by
  // reading the session back.
  const user = await fetchSession()
  if (!user) throw new Error('Invalid email or password.')
  return user
}

export async function signOut(): Promise<void> {
  const csrfToken = await getCsrfToken()
  const body = new URLSearchParams({
    csrfToken,
    callbackUrl: window.location.origin,
    json: 'true',
  })
  await fetch('/auth/signout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    credentials: 'include',
  })
}

export async function register(
  email: string,
  password: string,
  name: string,
): Promise<void> {
  const res = await fetch('/api/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name }),
    credentials: 'include',
  })
  await jsonOrThrow(res)
}

// ----- Bookings -----

export async function fetchBookings(date: string): Promise<Booking[]> {
  const res = await fetch(`/api/bookings?date=${encodeURIComponent(date)}`, {
    credentials: 'include',
  })
  const data = (await jsonOrThrow(res)) as { bookings: Booking[] }
  return data.bookings
}

export async function createBooking(
  date: string,
  hour: number,
  lane: number,
): Promise<void> {
  const res = await fetch('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ date, hour, lane }),
    credentials: 'include',
  })
  await jsonOrThrow(res)
}

export async function deleteBooking(
  date: string,
  hour: number,
  lane: number,
): Promise<void> {
  const res = await fetch('/api/bookings', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ date, hour, lane }),
    credentials: 'include',
  })
  await jsonOrThrow(res)
}
