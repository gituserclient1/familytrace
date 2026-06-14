import { NavLink, useLocation } from 'react-router-dom'

/**
 * BottomNav — the persistent three-tab navigation bar.
 *
 * Tabs: Map · Friends · Settings
 *
 * The Friends tab shows a red notification dot when there are pending
 * incoming friend requests (wired up in Milestone 3).
 *
 * Uses react-router NavLink so the active tab is highlighted automatically.
 * `end` prop on the root "/" route prevents it matching all child routes.
 */

function MapIcon({ active }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" strokeWidth={active ? 2 : 1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round"
        d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
    </svg>
  )
}

function FriendsIcon({ active }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" strokeWidth={active ? 2 : 1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round"
        d="M17 20h5v-2a4 4 0 00-5.197-3.8M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a4 4 0 015.197-3.8M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function SettingsIcon({ active }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" strokeWidth={active ? 2 : 1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round"
        d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

const TABS = [
  { to: '/',         label: 'Map',      Icon: MapIcon      },
  { to: '/friends',  label: 'Friends',  Icon: FriendsIcon, hasBadge: true },
  { to: '/settings', label: 'Settings', Icon: SettingsIcon },
]

export default function BottomNav() {
  const { pathname } = useLocation()
  // pendingCount will come from the store in Milestone 3; default 0 for now
  const pendingCount = 0

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-stretch border-t border-gray-100 bg-white/90 backdrop-blur-sm">
      {TABS.map(({ to, label, Icon, hasBadge }) => {
        const active = to === '/' ? pathname === '/' : pathname.startsWith(to)
        return (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className="relative flex flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium
              transition-colors duration-150"
            style={({ isActive }) => ({
              color: isActive ? '#4f46e5' : '#9ca3af',
            })}
          >
            <div className="relative">
              <Icon active={active} />
              {hasBadge && pendingCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center
                  rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {pendingCount}
                </span>
              )}
            </div>
            {label}
          </NavLink>
        )
      })}
    </nav>
  )
}
