/**
 * Avatar — displays a coloured circle with the user's initials.
 *
 * We derive initials from displayName (first letter of each word, max 2)
 * and pick a background colour from a deterministic palette based on the
 * user's id, so the same person always gets the same colour across sessions.
 */

const PALETTE = [
  'bg-indigo-100 text-indigo-700',
  'bg-violet-100 text-violet-700',
  'bg-sky-100    text-sky-700',
  'bg-teal-100   text-teal-700',
  'bg-emerald-100 text-emerald-700',
  'bg-rose-100   text-rose-700',
  'bg-orange-100 text-orange-700',
  'bg-amber-100  text-amber-700',
]

function getInitials(name) {
  if (!name) return '?'
  const words = name.trim().split(/\s+/)
  if (words.length === 1) return words[0][0].toUpperCase()
  return (words[0][0] + words[words.length - 1][0]).toUpperCase()
}

function getColour(seed) {
  if (!seed) return PALETTE[0]
  // Sum char codes for a cheap stable hash
  const hash = [...seed].reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  return PALETTE[hash % PALETTE.length]
}

export default function Avatar({ displayName, userId, size = 'md' }) {
  const initials = getInitials(displayName)
  const colour   = getColour(userId)

  const sizeClass = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-12 w-12 text-base',
  }[size] ?? 'h-10 w-10 text-sm'

  return (
    <div
      className={`flex flex-shrink-0 items-center justify-center rounded-full font-semibold ${sizeClass} ${colour}`}
      aria-hidden="true"
    >
      {initials}
    </div>
  )
}
