import { useState } from 'react'
import { supabase } from '../lib/supabase'
import useAppStore from '../store/useAppStore'
import Avatar from '../components/ui/Avatar'
import { useToast } from '../components/ui/Toast'

/**
 * SettingsPage — profile overview + the master location-sharing toggle.
 *
 * The sharing toggle is the most important control in the entire app from
 * a privacy perspective. It:
 *  1. Updates `isSharing` in the Zustand store → starts/stops the interval in useLocation
 *  2. Persists the new value to `profiles.is_sharing_location` in the DB
 *     so it survives page reloads
 */

export default function SettingsPage() {
  const { user, profile, isSharing, setIsSharing } = useAppStore()
  const { toast } = useToast()
  const [togglingShare, setTogglingShare] = useState(false)

  // ── Sharing toggle ─────────────────────────────────────────────────────────
  const handleSharingToggle = async () => {
    if (togglingShare) return
    setTogglingShare(true)

    const next = !isSharing

    // Check browser geolocation support before turning on
    if (next && !navigator.geolocation) {
      toast('Your browser does not support location sharing.', 'error')
      setTogglingShare(false)
      return
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_sharing_location: next })
        .eq('id', user.id)

      if (error) throw error

      setIsSharing(next)
      toast(
        next
          ? 'Location sharing is on. Friends can see you.'
          : 'Location sharing is off. You are hidden.',
        next ? 'success' : 'info'
      )
    } catch (err) {
      toast(err.message ?? 'Could not update sharing preference.', 'error')
    } finally {
      setTogglingShare(false)
    }
  }

  // ── Sign out ───────────────────────────────────────────────────────────────
  const handleSignOut = async () => {
    // Turn off sharing before signing out so friends see the marker disappear
    if (isSharing) {
      await supabase
        .from('profiles')
        .update({ is_sharing_location: false })
        .eq('id', user.id)
    }
    await supabase.auth.signOut()
    // useAuth.js onAuthStateChange fires clearAuth() → App.jsx routes to /auth
  }

  const displayName = profile?.display_name || profile?.username || user?.email

  return (
    <div className="flex h-screen flex-col">

      {/* ── Top bar ── */}
      <div className="border-b border-gray-100 bg-white px-4 py-3">
        <h1 className="text-base font-semibold text-gray-900">Settings</h1>
      </div>

      <div className="flex-1 overflow-y-auto pb-16">

        {/* ── Profile card ── */}
        <div className="mx-4 mt-4 rounded-2xl bg-white p-5 ring-1 ring-gray-100">
          <div className="flex items-center gap-4">
            <Avatar displayName={displayName} userId={user?.id} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-gray-900">{displayName}</p>
              <p className="text-sm text-gray-400">@{profile?.username ?? '—'}</p>
              <p className="text-xs text-gray-300 mt-0.5">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* ── Location sharing section ── */}
        <div className="mx-4 mt-4 rounded-2xl bg-white ring-1 ring-gray-100 overflow-hidden">
          <div className="px-5 py-3 bg-gray-50 border-b border-gray-100">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Location</p>
          </div>

          <div className="px-5 py-4">
            <div className="flex items-center justify-between">
              <div className="flex-1 pr-4">
                <p className="text-sm font-medium text-gray-900">Share my location</p>
                <p className={`mt-0.5 text-xs ${isSharing ? 'text-emerald-600' : 'text-gray-400'}`}>
                  {isSharing
                    ? 'Friends can see where you are'
                    : 'Your location is hidden from everyone'}
                </p>
              </div>

              {/* Toggle switch */}
              <button
                type="button"
                role="switch"
                aria-checked={isSharing}
                onClick={handleSharingToggle}
                disabled={togglingShare}
                className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full
                  border-2 border-transparent transition-colors duration-200 ease-in-out
                  focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2
                  disabled:opacity-60
                  ${isSharing ? 'bg-indigo-600' : 'bg-gray-200'}`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full
                    bg-white shadow transition duration-200 ease-in-out
                    ${isSharing ? 'translate-x-5' : 'translate-x-0'}`}
                />
              </button>
            </div>

            {/* Explanatory note — visible when sharing is on */}
            {isSharing && (
              <div className="mt-3 rounded-xl bg-emerald-50 px-3 py-2.5">
                <p className="text-xs text-emerald-700">
                  Your location updates every 60 seconds. Only accepted friends can see it.
                  Turn this off at any time to hide immediately.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ── Account section ── */}
        <div className="mx-4 mt-4 rounded-2xl bg-white ring-1 ring-gray-100 overflow-hidden">
          <div className="px-5 py-3 bg-gray-50 border-b border-gray-100">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Account</p>
          </div>

          {/* Edit display name — wired up in Milestone 6 */}
          <button
            className="flex w-full items-center justify-between border-b border-gray-50 px-5 py-4
              text-sm text-gray-700 hover:bg-gray-50 transition active:bg-gray-100"
          >
            <span>Display name</span>
            <span className="flex items-center gap-1 text-gray-400">
              {profile?.display_name}
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </span>
          </button>

          {/* Change password — wired up in Milestone 6 */}
          <button
            className="flex w-full items-center justify-between border-b border-gray-50 px-5 py-4
              text-sm text-gray-700 hover:bg-gray-50 transition active:bg-gray-100"
          >
            <span>Change password</span>
            <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* Sign out */}
          <button
            onClick={handleSignOut}
            className="flex w-full items-center justify-between px-5 py-4
              text-sm font-medium text-red-500 hover:bg-red-50 transition active:bg-red-100"
          >
            Sign out
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>

        {/* Version footer */}
        <p className="mt-6 text-center text-xs text-gray-300">FamilyTrace v0.1</p>
      </div>
    </div>
  )
}
