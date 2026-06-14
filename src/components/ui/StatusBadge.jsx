/**
 * StatusBadge — a small coloured pill conveying a user or sharing status.
 *
 * variant:
 *   'sharing'  → green  "Sharing location"
 *   'offline'  → gray   "Not sharing"
 *   'pending'  → amber  "Request pending"
 *   'online'   → teal   "Online"
 */

const VARIANTS = {
  sharing: {
    classes: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    dot: 'bg-emerald-500 animate-pulse',
    label: 'Sharing location',
  },
  offline: {
    classes: 'bg-gray-100 text-gray-500 ring-1 ring-gray-200',
    dot: 'bg-gray-400',
    label: 'Not sharing',
  },
  pending: {
    classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
    dot: 'bg-amber-500',
    label: 'Pending',
  },
  online: {
    classes: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200',
    dot: 'bg-teal-500',
    label: 'Online',
  },
}

export default function StatusBadge({ variant = 'offline', label }) {
  const v = VARIANTS[variant] ?? VARIANTS.offline
  const displayLabel = label ?? v.label

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${v.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${v.dot}`} />
      {displayLabel}
    </span>
  )
}
