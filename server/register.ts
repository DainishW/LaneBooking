import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { Prisma } from '@prisma/client'
import { prisma } from './prisma'

export const registerRouter = Router()

// POST /api/register { email, password, name }
// Creates an account; does not sign the user in (the client calls signIn next).
registerRouter.post('/register', async (req, res) => {
  const email = String(req.body?.email ?? '')
    .trim()
    .toLowerCase()
  const password = String(req.body?.password ?? '')
  const name = String(req.body?.name ?? '').trim()

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' })
  }
  if (password.length < 8) {
    return res
      .status(400)
      .json({ error: 'Password must be at least 8 characters.' })
  }
  if (!name) {
    return res.status(400).json({ error: 'Please enter your name.' })
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10)
    await prisma.user.create({ data: { email, name, passwordHash } })
    return res.status(201).json({ ok: true })
  } catch (err) {
    // Unique constraint on email — account already exists.
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002'
    ) {
      return res
        .status(409)
        .json({ error: 'An account with that email already exists.' })
    }
    return res.status(500).json({ error: 'Could not create account.' })
  }
})
