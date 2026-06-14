import { useEffect } from 'react'
import { supabase } from '../lib/supabase'
import useAppStore from '../store/useAppStore'
import { LOCATION_CHANNEL, FRIENDSHIP_STATUS } from '../lib/constants'

/**
 * useFriends — fetches the accepted friends list and keeps it fresh.
 *
 * Also subscribes to the LOCATION_CHANNEL Realtime broadcast so any location
 * update from a friend instantly updates the map without re-querying the DB.
 *
 * Mount this once inside the authenticated layout (alongside useLocation).
 * The data lands in the Zustand store, so any component can read it.
 */
export function useFriends() {
  const { user, setFriends, updateFriendLocation } = useAppStore()

  // ── Load the friends list from the DB ─────────────────────────────────────
  const loadFriends = async () => {
    if (!user) return

    // We need to join profiles for both sides of the friendship.
    // Supabase doesn't support OR-conditions on joins cleanly, so we fetch
    // both directions and merge them client-side.
    const { data, error } = await supabase
      .from('friendships')
      .select(`
        id,
        status,
        requester_id,
        addressee_id,
        requester:profiles!friendships_requester_id_fkey(id, username, display_name, is_sharing_location),
        addressee:profiles!friendships_addressee_id_fkey(id, username, display_name, is_sharing_location)
      `)
      .eq('status', FRIENDSHIP_STATUS.ACCEPTED)
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)

    if (error) {
      console.error('[useFriends] Failed to load friends:', error.message)
      return
    }

    // Normalize: for each friendship row, surface the OTHER person's profile
    const friends = (data ?? []).map((row) =>
      row.requester_id === user.id ? row.addressee : row.requester
    )

    setFriends(friends)
  }

  // ── Subscribe to live location broadcasts ─────────────────────────────────
  useEffect(() => {
    if (!user) return

    loadFriends()

    const channel = supabase
      .channel(`${LOCATION_CHANNEL}-listener`)
      .on('broadcast', { event: 'location' }, ({ payload }) => {
        // Only update state if this is a friend (not our own echo)
        if (payload.userId === user.id) return

        if (payload.stopped) {
          // Friend turned sharing off — remove their location so marker disappears
          updateFriendLocation(payload.userId, null)
        } else {
          updateFriendLocation(payload.userId, {
            latitude:    payload.latitude,
            longitude:   payload.longitude,
            accuracy:    payload.accuracy,
            recorded_at: payload.recorded_at,
          })
        }
      })
      .subscribe()

    return () => supabase.removeChannel(channel)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])
}
