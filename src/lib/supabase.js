import { createClient } from '@supabase/supabase-js'

const supabaseUrl  = import.meta.env.VITE_SUPABASE_URL
const supabaseAnon = import.meta.env.VITE_SUPABASE_ANON_KEY

// Fail loudly at boot if env vars are missing — much easier to debug than a
// cryptic "cannot read property of undefined" somewhere inside the app.
if (!supabaseUrl || !supabaseAnon) {
  throw new Error(
    '[FamilyTrace] Missing Supabase env vars.\n' +
    'Copy .env.local.example → .env.local and fill in your project values.'
  )
}

// createClient is designed to be called once and reused.
// Exporting the singleton means every file that does:
//   import { supabase } from '@/lib/supabase'
// gets the same client, the same session, the same realtime socket.
export const supabase = createClient(supabaseUrl, supabaseAnon, {
  auth: {
    // Persist the JWT in localStorage so users stay logged in across page reloads.
    // This is safe for a web app running on HTTPS; don't disable it.
    persistSession: true,
    // Automatically refresh the token before it expires (Supabase default behaviour).
    autoRefreshToken: true,
  },
})
