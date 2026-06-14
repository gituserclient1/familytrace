// Location update interval — how often we push the user's position to Supabase.
// 60 seconds balances freshness with battery life and Supabase write quotas.
export const LOCATION_UPDATE_INTERVAL_MS = 60_000

// Geolocation options passed to navigator.geolocation.getCurrentPosition()
export const GEO_OPTIONS = {
  // Use GPS/cell rather than IP fallback — more accurate for a tracking app
  enableHighAccuracy: true,
  // Allow a cached position up to 45s old between forced refreshes
  maximumAge: 45_000,
  // Give the device up to 10s to respond before we treat it as an error
  timeout: 10_000,
}

// Supabase Realtime channel name for live location broadcasts.
// All users subscribe to this; RLS on the DB query filters which locations
// they can actually read.
export const LOCATION_CHANNEL = 'live-locations'

// Friendship status values — mirrors the DB enum so there's one place to change them
export const FRIENDSHIP_STATUS = {
  PENDING:  'pending',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  BLOCKED:  'blocked',
}

// Default map centre (world view) — zoomed out so no single city is implied
export const DEFAULT_MAP_CENTER = [20, 0]
export const DEFAULT_MAP_ZOOM   = 2
