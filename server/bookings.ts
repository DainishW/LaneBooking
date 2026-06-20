import { Router } from 'express'
import { Prisma } from '@prisma/client'
import { prisma } from './prisma'
import { getSessionUser } from './auth'
import { isValidSlot } from '../src/lib/pool'
import { isValidDate } from '../src/lib/format'

export const bookingsRouter = Router()

// GET /api/bookings?date=YYYY-MM-DD
// Public: anyone can view the day's schedule. Returns one entry per booked slot.
bookingsRouter.get('/bookings', async (req, res) => {
  const date = String(req.query.date ?? '')
  if (!isValidDate(date)) {
    return res.status(400).json({ error: 'Invalid date.' })
  }
  const bookings = await prisma.booking.findMany({
    where: { date },
    select: { hour: true, lane: true, name: true, userId: true },
  })
  return res.json({ date, bookings })
})

// POST /api/bookings { date, hour, lane } — requires sign-in.
bookingsRouter.post('/bookings', async (req, res) => {
  const user = await getSessionUser(req)
  if (!user) {
    return res.status(401).json({ error: 'Please sign in to book a lane.' })
  }

  const date = String(req.body?.date ?? '')
  const hour = Number(req.body?.hour)
  const lane = Number(req.body?.lane)

  if (!isValidDate(date) || !isValidSlot(hour, lane)) {
    return res.status(400).json({ error: 'Invalid slot.' })
  }

  try {
    await prisma.booking.create({
      data: { date, hour, lane, userId: user.id, name: user.name ?? 'Swimmer' },
    })
    return res.status(201).json({ ok: true })
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002'
    ) {
      // Unique [date,hour,lane] — someone took the slot first.
      return res
        .status(409)
        .json({ error: 'That slot was just booked by someone else.' })
    }
    return res.status(500).json({ error: 'Could not create booking.' })
  }
})

// DELETE /api/bookings { date, hour, lane } — requires sign-in; owner only.
bookingsRouter.delete('/bookings', async (req, res) => {
  const user = await getSessionUser(req)
  if (!user) {
    return res.status(401).json({ error: 'Please sign in to manage bookings.' })
  }

  const date = String(req.body?.date ?? '')
  const hour = Number(req.body?.hour)
  const lane = Number(req.body?.lane)

  if (!isValidDate(date) || !isValidSlot(hour, lane)) {
    return res.status(400).json({ error: 'Invalid slot.' })
  }

  // deleteMany scoped to userId so a user can only cancel their own booking.
  await prisma.booking.deleteMany({
    where: { date, hour, lane, userId: user.id },
  })
  return res.json({ ok: true })
})
