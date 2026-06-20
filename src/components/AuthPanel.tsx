import { useState } from 'react'
import { register, signIn, type SessionUser } from '../lib/api'

// In-SPA login / register form. On success it hands the signed-in user back to
// the parent so the booking grid unlocks.
export function AuthPanel({ onSignedIn }: { onSignedIn: (user: SessionUser) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const isRegister = mode === 'register'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (isRegister) {
        await register(email, password, name)
      }
      const user = await signIn(email, password)
      onSignedIn(user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-panel">
      <div className="tabs">
        <button
          type="button"
          className={!isRegister ? 'active' : ''}
          onClick={() => {
            setMode('login')
            setError(null)
          }}
        >
          Sign in
        </button>
        <button
          type="button"
          className={isRegister ? 'active' : ''}
          onClick={() => {
            setMode('register')
            setError(null)
          }}
        >
          Create account
        </button>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        {isRegister ? (
          <label className="field">
            <span>Name</span>
            <input
              type="text"
              value={name}
              required
              autoComplete="name"
              placeholder="e.g. Alex"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        ) : null}

        <label className="field">
          <span>Email</span>
          <input
            type="email"
            value={email}
            required
            autoComplete="email"
            placeholder="you@example.com"
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            required
            minLength={8}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error ? <p className="form-error">{error}</p> : null}

        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? 'Please wait…' : isRegister ? 'Create account & sign in' : 'Sign in'}
        </button>
      </form>
    </section>
  )
}
