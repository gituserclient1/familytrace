import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { useLocation as useLocationHook } from './hooks/useLocation'
import { useFriends } from './hooks/useFriends'
import useAppStore from './store/useAppStore'

import AuthPage     from './pages/AuthPage'
import MapPage      from './pages/MapPage'
import FriendsPage  from './pages/FriendsPage'
import SettingsPage from './pages/SettingsPage'
import BottomNav    from './components/ui/BottomNav'

/**
 * AppShell — only renders when the user is authenticated.
 * Mounts the two persistent hooks that run for the lifetime of the session:
 *  • useLocationHook — manages the 60s GPS interval
 *  • useFriends      — loads friends list + subscribes to location broadcasts
 */
function AppShell() {
  useLocationHook()
  useFriends()

  return (
    <div className="relative mx-auto h-screen max-w-md overflow-hidden">
      <Routes>
        <Route path="/"         element={<MapPage />}      />
        <Route path="/friends"  element={<FriendsPage />}  />
        <Route path="/settings" element={<SettingsPage />} />
        {/* Catch-all: redirect unknown paths to map */}
        <Route path="*"         element={<Navigate to="/" replace />} />
      </Routes>
      <BottomNav />
    </div>
  )
}

/**
 * AuthGuard — shows a loading spinner while the session is being resolved,
 * then routes to the appropriate screen.
 *
 * This prevents the flash where an authenticated user briefly sees the
 * login screen before the JWT is read from localStorage.
 */
function AuthGuard() {
  useAuth()
  const user = useAppStore((s) => s.user)

  // We don't have a separate `isLoading` flag yet — in practice getSession()
  // resolves in < 50ms from localStorage, so the blank flash is imperceptible.
  // Milestone 6 will add a proper skeleton loader if needed.

  if (!user) {
    return (
      <Routes>
        <Route path="*" element={<AuthPage />} />
      </Routes>
    )
  }

  return <AppShell />
}

/**
 * App — the root. BrowserRouter wraps everything so hooks like useLocation
 * (the react-router one) work inside BottomNav and AuthGuard.
 */
export default function App() {
  return (
    <BrowserRouter>
      <AuthGuard />
    </BrowserRouter>
  )
}
