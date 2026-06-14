import { useEffect, useRef, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import useAppStore from '../store/useAppStore'
import { LOCATION_UPDATE_INTERVAL_MS, GEO_OPTIONS, LOCATION_CHANNEL } from '../lib/constants'

/**
 * useLocation — drives the entire location-sharing lifecycle.
 *
 * Mount this once inside a layout that only renders when the user is logged in.
 * It watches `isSharing` from the store and:
 *
 *  • When sharing turns ON  → asks for geolocation permission, runs an
 *    immediate first ping, then sets up the 60-second interval.
 *  • When sharing turns OFF → clears the interval and sends a "stopped" flag
 *    via Realtime so friends' maps remove the marker immediately.
 *
 * The location is written to the DB with an UPSERT on user_id, so there's
 * always exactly one row per user — no history, no growing table.
 *
 * It also publishes to the LOCATION_CHANNEL Realtime broadcast so friends who
 * are already on the map screen get a near-instant marker update without having
 * to query the DB.
 */
export function useLocation() {
  const { user, isSharing, setIsSharing } = useAppStore()
  const intervalRef = useRef(null)
  const channelRef  = useRef(null)

  // ── Broadcast a position over Realtime ────────────────────────────────────
  const broadcast = useCallback((payload) => {
    channelRef.current?.send({
      type: 'broadcast',
      event: 'location',
      payload,
    })
  }, [])

  // ── Push one position to the database + broadcast ─────────────────────────
  const pushLocation = useCallback(async () => {
    if (!user) return

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords
        const recorded_at = new Date().toISOString()

        // Upsert — if a row already exists for this user_id, it updates in place.
        // This keeps the locations table at exactly one row per user.
        const { error } = await supabase.from('locations').upsert(
          { user_id: user.id, latitude, longitude, accuracy, recorded_at },
          { onConflict: 'user_id' }
        )

        if (error) {
          console.error('[useLocation] DB upsert failed:', error.message)
          return
        }

        // Broadcast for friends already watching the map
        broadcast({ userId: user.id, latitude, longitude, accuracy, recorded_at })
      },
      (err) => {
        // The user denied permission or the device can't get a fix.
        // Stop sharing rather than silently failing.
        console.warn('[useLocation] Geolocation error:', err.message)
        setIsSharing(false)
        supabase
          .from('profiles')
          .update({ is_sharing_location: false })
          .eq('id', user.id)
          .then(() => {})
      },
      GEO_OPTIONS
    )
  }, [user, broadcast, setIsSharing])

  // ── Start / stop the interval whenever isSharing changes ─────────────────
  useEffect(() => {
    if (!user) return

    if (isSharing) {
      // Immediate first ping so the map doesn't wait a full minute
      pushLocation()
      intervalRef.current = setInterval(pushLocation, LOCATION_UPDATE_INTERVAL_MS)
    } else {
      clearInterval(intervalRef.current)
      intervalRef.current = null
      // Tell friends' maps to remove our marker right away
      broadcast({ userId: user.id, stopped: true })
    }

    return () => clearInterval(intervalRef.current)
  }, [isSharing, user, pushLocation, broadcast])

  // ── Subscribe to the Realtime broadcast channel once on mount ─────────────
  useEffect(() => {
    if (!user) return

    channelRef.current = supabase.channel(LOCATION_CHANNEL)
    channelRef.current.subscribe()

    return () => {
      supabase.removeChannel(channelRef.current)
    }
  }, [user])
}
