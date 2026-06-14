import { useEffect, useRef } from 'react'
import useAppStore from '../store/useAppStore'
import StatusBadge from '../components/ui/StatusBadge'
import Avatar from '../components/ui/Avatar'
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from '../lib/constants'

/**
 * MapPage — the home screen of FamilyTrace.
 *
 * We initialise Leaflet directly (not via react-leaflet) because it gives us
 * fine-grained control over marker updates without re-mounting the entire map
 * component on every position change.
 *
 * Renders:
 *  • An OpenStreetMap tile layer via Leaflet
 *  • The user's own position as a pulsing blue dot
 *  • Each friend's position as a labelled marker
 *  • A sharing status badge + compact friend list below the map
 */

export default function MapPage() {
  const { profile, isSharing, friends, friendLocations } = useAppStore()

  const mapRef       = useRef(null)  // the Leaflet Map instance
  const mapElRef     = useRef(null)  // the DOM div the map mounts into
  const selfMarkerRef    = useRef(null)
  const friendMarkersRef = useRef({}) // { [userId]: L.Marker }

  // ── Initialise Leaflet map once ───────────────────────────────────────────
  useEffect(() => {
    if (mapRef.current || !mapElRef.current) return

    // Leaflet is loaded via CDN in index.html; access via window.L
    const L = window.L

    mapRef.current = L.map(mapElRef.current, {
      center: DEFAULT_MAP_CENTER,
      zoom:   DEFAULT_MAP_ZOOM,
      zoomControl: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(mapRef.current)

    return () => {
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [])

  // ── Update own-location marker when sharing ───────────────────────────────
  // The actual position data comes from the store once useLocation() has run a push.
  // For now we use the Geolocation API directly here for display only.
  useEffect(() => {
    if (!mapRef.current) return
    const L = window.L

    if (!isSharing) {
      selfMarkerRef.current?.remove()
      selfMarkerRef.current = null
      return
    }

    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude: lat, longitude: lng } = pos.coords

      if (selfMarkerRef.current) {
        selfMarkerRef.current.setLatLng([lat, lng])
      } else {
        // Custom pulsing "you are here" marker using a simple circle div icon
        const icon = L.divIcon({
          className: '',
          html: `<div style="
            width:16px;height:16px;
            border-radius:50%;
            background:#4f46e5;
            border:3px solid white;
            box-shadow:0 0 0 4px rgba(79,70,229,0.25)">
          </div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        })

        selfMarkerRef.current = L.marker([lat, lng], { icon })
          .addTo(mapRef.current)
          .bindPopup(`<strong>${profile?.display_name ?? 'You'}</strong><br>This is you`)

        mapRef.current.setView([lat, lng], 14)
      }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSharing])

  // ── Update friend markers when friendLocations changes ────────────────────
  useEffect(() => {
    if (!mapRef.current) return
    const L = window.L

    Object.entries(friendLocations).forEach(([userId, loc]) => {
      const friend = friends.find((f) => f.id === userId)
      if (!friend) return

      if (!loc) {
        // Friend stopped sharing — remove marker
        friendMarkersRef.current[userId]?.remove()
        delete friendMarkersRef.current[userId]
        return
      }

      const { latitude: lat, longitude: lng, recorded_at } = loc
      const label = friend.display_name || friend.username

      if (friendMarkersRef.current[userId]) {
        friendMarkersRef.current[userId].setLatLng([lat, lng])
      } else {
        const icon = L.divIcon({
          className: '',
          html: `<div style="
            background:#4f46e5;color:white;
            padding:3px 8px;border-radius:12px;
            font-size:12px;font-weight:600;
            white-space:nowrap;
            box-shadow:0 2px 6px rgba(0,0,0,0.2)">
            ${label}
          </div>`,
          iconAnchor: [0, 0],
        })

        const lastSeen = recorded_at
          ? new Date(recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'unknown'

        friendMarkersRef.current[userId] = L.marker([lat, lng], { icon })
          .addTo(mapRef.current)
          .bindPopup(`<strong>${label}</strong><br>Last seen: ${lastSeen}`)
      }
    })
  }, [friendLocations, friends])

  // ── Format "last seen" relative time ─────────────────────────────────────
  const relativeTime = (isoString) => {
    if (!isoString) return 'unknown'
    const diff = Math.floor((Date.now() - new Date(isoString)) / 1000)
    if (diff < 90)         return 'just now'
    if (diff < 3600)       return `${Math.floor(diff / 60)} min ago`
    if (diff < 86400)      return `${Math.floor(diff / 3600)} hr ago`
    return 'over a day ago'
  }

  return (
    <div className="flex h-screen flex-col">

      {/* ── Top bar ── */}
      <div className="flex items-center justify-between border-b border-gray-100 bg-white px-4 py-3">
        <h1 className="text-base font-semibold text-gray-900">Map</h1>
        <StatusBadge variant={isSharing ? 'sharing' : 'offline'} />
      </div>

      {/* ── Leaflet map ── */}
      <div ref={mapElRef} className="flex-1" />

      {/* ── Friend list panel (scrollable strip below the map) ── */}
      <div className="border-t border-gray-100 bg-white pb-16">
        {friends.length === 0 ? (
          <p className="px-4 py-4 text-center text-sm text-gray-400">
            Add friends to see their locations here
          </p>
        ) : (
          <ul className="divide-y divide-gray-50">
            {friends.map((friend) => {
              const loc = friendLocations[friend.id]
              const sharing = friend.is_sharing_location && !!loc
              return (
                <li
                  key={friend.id}
                  className="flex items-center gap-3 px-4 py-3 active:bg-gray-50 cursor-pointer"
                  onClick={() => {
                    // Pan the map to this friend's location
                    if (loc && mapRef.current) {
                      mapRef.current.setView([loc.latitude, loc.longitude], 14)
                      friendMarkersRef.current[friend.id]?.openPopup()
                    }
                  }}
                >
                  <Avatar
                    displayName={friend.display_name || friend.username}
                    userId={friend.id}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900">
                      {friend.display_name || friend.username}
                    </p>
                    <p className="text-xs text-gray-400">
                      {sharing
                        ? relativeTime(loc?.recorded_at)
                        : 'Location not shared'}
                    </p>
                  </div>
                  <StatusBadge variant={sharing ? 'sharing' : 'offline'} />
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
