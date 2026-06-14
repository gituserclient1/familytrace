import { useEffect } from 'react'
import { supabase } from '../lib/supabase'
import useAppStore from '../store/useAppStore'

/**
 * useAuth — bootstraps and maintains authentication state.
 *
 * Call this ONCE, at the top of the component tree (App.jsx).
 * It does three things:
 *
 *  1. On mount, fetches the current session so returning visitors don't see
 *     the login screen while the session is still valid.
 *  2. Subscribes to onAuthStateChange so sign-in / sign-out events
 *     automatically update the store from anywhere in the app.
 *  3. When a user is present, fetches their profile row from the DB and
 *     seeds the `isSharing` toggle from the saved value.
 *
 * Returns `{ isLoading }` — the parent should show a spinner until false.
 */
export function useAuth() {
  const { setUser, setProfile, setIsSharing, clearAuth } = useAppStore()

  // Fetch the profile row for a given Supabase user and push it into the store.
  const loadProfile = async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error) {
      // Profile might not exist yet on first login (trigger may be slow).
      // We silently ignore here; the trigger will create it shortly.
      console.warn('[useAuth] Could not load profile:', error.message)
      return
    }

    setProfile(data)
    // Sync the sharing toggle from the database value so it survives page reloads
    setIsSharing(data.is_sharing_location ?? false)
  }

  useEffect(() => {
    // ── Step 1: read the existing session synchronously ──────────────────────
    // getSession() is cheap (reads from localStorage) and resolves immediately.
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user)
        loadProfile(session.user.id)
      }
    })

    // ── Step 2: listen for future auth events ─────────────────────────────
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          setUser(session.user)
          loadProfile(session.user.id)
        } else {
          // SIGNED_OUT or token expired
          clearAuth()
        }
      }
    )

    // Unsubscribe when the component unmounts (app teardown)
    return () => subscription.unsubscribe()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
