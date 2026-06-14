import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useToast } from '../components/ui/Toast'

/**
 * AuthPage — the single screen shown to unauthenticated visitors.
 *
 * Two modes toggled by a tab bar:
 *   • Sign in  — email + password → supabase.auth.signInWithPassword()
 *   • Register — email + password + username → supabase.auth.signUp()
 *
 * On successful sign-in, the onAuthStateChange listener in useAuth.js
 * picks up the new session and redirects to the main app automatically.
 * We don't need to navigate manually here.
 *
 * On successful registration, Supabase sends a confirmation email by default.
 * We show a "check your inbox" message instead of auto-logging in, because
 * unconfirmed accounts can't create profiles (our DB trigger guards this).
 */

export default function AuthPage() {
  const { toast } = useToast()
  const [mode, setMode]         = useState('signin')  // 'signin' | 'register'
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [loading, setLoading]   = useState(false)
  const [registered, setRegistered] = useState(false)

  const isRegister = mode === 'register'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (isRegister) {
        // Basic validation before hitting the network
        if (username.length < 3) {
          toast('Username must be at least 3 characters.', 'error')
          return
        }
        if (!/^[a-z0-9_]+$/.test(username)) {
          toast('Username can only contain lowercase letters, numbers, and underscores.', 'error')
          return
        }

        // Sign up — the `data.username` option is passed to the user_metadata
        // field so our DB trigger can use it when creating the profiles row.
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { username, display_name: username },
          },
        })

        if (error) throw error

        // Supabase requires email confirmation by default.
        // Show the success state rather than trying to navigate.
        setRegistered(true)

      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        // useAuth.js onAuthStateChange fires → user is set → App.jsx routes to '/'
      }
    } catch (err) {
      // Supabase returns user-readable messages for common cases
      toast(err.message ?? 'Something went wrong. Please try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  // ── Post-registration confirmation screen ──────────────────────────────────
  if (registered) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-6">
        <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm ring-1 ring-gray-100 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50">
            <svg className="h-7 w-7 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-900">Check your inbox</h2>
          <p className="mt-2 text-sm text-gray-500">
            We sent a confirmation link to <strong>{email}</strong>.
            Click it to activate your account, then come back to sign in.
          </p>
          <button
            onClick={() => { setMode('signin'); setRegistered(false) }}
            className="mt-6 w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white
              transition hover:bg-indigo-700 active:scale-[0.98]"
          >
            Back to sign in
          </button>
        </div>
      </div>
    )
  }

  // ── Main auth form ─────────────────────────────────────────────────────────
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-6">
      <div className="w-full max-w-sm">

        {/* Brand header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600">
            <svg className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold text-gray-900">FamilyTrace</h1>
          <p className="mt-1 text-sm text-gray-500">Stay connected, safely</p>
        </div>

        {/* Mode tabs */}
        <div className="mb-6 flex rounded-xl bg-gray-100 p-1">
          {[['signin', 'Sign in'], ['register', 'Create account']].map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors duration-150
                ${mode === m
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
                }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Form card */}
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
          <form onSubmit={handleSubmit} className="space-y-4">

            {isRegister && (
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  placeholder="e.g. sarah_j"
                  required
                  autoComplete="username"
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900
                    placeholder:text-gray-400 focus:border-indigo-400 focus:outline-none focus:ring-2
                    focus:ring-indigo-100 transition"
                />
                <p className="mt-1 text-xs text-gray-400">
                  Lowercase letters, numbers, and underscores only
                </p>
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900
                  placeholder:text-gray-400 focus:border-indigo-400 focus:outline-none focus:ring-2
                  focus:ring-indigo-100 transition"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isRegister ? 'At least 8 characters' : ''}
                required
                minLength={8}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900
                  placeholder:text-gray-400 focus:border-indigo-400 focus:outline-none focus:ring-2
                  focus:ring-indigo-100 transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white
                transition hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-60"
            >
              {loading
                ? (isRegister ? 'Creating account…' : 'Signing in…')
                : (isRegister ? 'Create account' : 'Sign in')}
            </button>
          </form>

          {/* Forgot password — only shown on sign in */}
          {!isRegister && (
            <button
              type="button"
              onClick={async () => {
                if (!email) {
                  toast('Enter your email address first.', 'info')
                  return
                }
                const { error } = await supabase.auth.resetPasswordForEmail(email)
                if (error) toast(error.message, 'error')
                else toast('Password reset link sent — check your inbox.', 'success')
              }}
              className="mt-4 w-full text-center text-xs text-gray-400 hover:text-indigo-600 transition"
            >
              Forgot password?
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
