import useAppStore from '../store/useAppStore'
import Avatar from '../components/ui/Avatar'
import StatusBadge from '../components/ui/StatusBadge'

/**
 * FriendsPage — manage your connections.
 *
 * Milestone 1 scaffold: renders the correct layout and empty-state copy.
 * The actual friend-request logic (search, send, accept, reject) is wired
 * up in Milestone 3. The store shape is already in place so this component
 * won't need structural changes — just the interaction handlers.
 */

export default function FriendsPage() {
  const { friends } = useAppStore()

  return (
    <div className="flex h-screen flex-col">

      {/* ── Top bar ── */}
      <div className="flex items-center justify-between border-b border-gray-100 bg-white px-4 py-3">
        <h1 className="text-base font-semibold text-gray-900">Friends</h1>
        {/* Add-friend button — wired up in Milestone 3 */}
        <button
          className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white
            transition hover:bg-indigo-700 active:scale-[0.98]"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
          </svg>
          Add friend
        </button>
      </div>

      {/* ── Scrollable content ── */}
      <div className="flex-1 overflow-y-auto pb-16">

        {/* Pending requests section — placeholder for M3 */}
        {/* Will render a banner here when pendingCount > 0 */}

        {/* Friends list */}
        {friends.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-8 py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50">
              <svg className="h-8 w-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M17 20h5v-2a4 4 0 00-5.197-3.8M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a4 4 0 015.197-3.8M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-900">No friends yet</p>
            <p className="mt-1 text-sm text-gray-400">
              Tap &ldquo;Add friend&rdquo; to search for people by username and send a request.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-50 px-4 pt-2">
            {friends.map((friend) => (
              <li key={friend.id} className="flex items-center gap-3 py-3">
                <Avatar
                  displayName={friend.display_name || friend.username}
                  userId={friend.id}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900">
                    {friend.display_name || friend.username}
                  </p>
                  <p className="text-xs text-gray-400">@{friend.username}</p>
                </div>
                <StatusBadge
                  variant={friend.is_sharing_location ? 'sharing' : 'offline'}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
