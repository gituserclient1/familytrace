import { create } from 'zustand'

/**
 * useAppStore — the single Zustand store for FamilyTrace.
 *
 * We keep three distinct slices here:
 *
 *  1. auth      — the currently signed-in Supabase user + their profile row
 *  2. sharing   — whether THIS user is actively broadcasting their location
 *  3. friends   — the live list of friends and their locations (populated in M3/M4)
 *
 * Zustand's flat object approach means any component can read a slice without
 * prop-drilling, and setting state is just one function call — no actions,
 * no reducers, no context providers.
 */
const useAppStore = create((set) => ({
  // ─── Auth slice ───────────────────────────────────────────────────────────
  // `user`    is the raw Supabase auth user object (has .id, .email, etc.)
  // `profile` is our own profiles table row (has .username, .display_name, etc.)
  user:    null,
  profile: null,

  setUser:    (user)    => set({ user }),
  setProfile: (profile) => set({ profile }),

  // Clears everything on sign-out
  clearAuth: () => set({ user: null, profile: null, isSharing: false }),

  // ─── Sharing slice ────────────────────────────────────────────────────────
  // `isSharing` drives the UI toggle AND controls whether the 60s interval runs.
  // It is initialised to false; once the profile loads we sync it from the DB.
  isSharing: false,

  setIsSharing: (isSharing) => set({ isSharing }),

  // ─── Friends slice ────────────────────────────────────────────────────────
  // Populated in Milestones 3 & 4; scaffolded here so components can read it
  // without crashing before those milestones are built.
  friends:         [],   // array of { id, username, display_name, ... }
  friendLocations: {},   // map of { [userId]: { lat, lng, recorded_at } }

  setFriends:         (friends)         => set({ friends }),
  setFriendLocations: (friendLocations) => set({ friendLocations }),
  updateFriendLocation: (userId, location) =>
    set((state) => ({
      friendLocations: { ...state.friendLocations, [userId]: location },
    })),
}))

export default useAppStore
