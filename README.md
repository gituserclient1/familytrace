# FamilyTrace

A free, privacy-first, simplified Life360 built for educational purposes.

> **Milestone 1 status:** Project scaffolding, Supabase auth + database schema,
> login/register, and the 3-tab app shell (Map / Friends / Settings) with
> placeholder data. Friend requests and live location updates are stubbed —
> they're built in Milestones 2–4.

---

## 1. Prerequisites

- [Node.js](https://nodejs.org/) 18+ and npm
- A free [Supabase](https://supabase.com/) account
- A free [Vercel](https://vercel.com/) account (for later deployment)

---

## 2. Set up Supabase

1. Go to [supabase.com](https://supabase.com/) → **New project**.
   - Choose any name and a strong database password (you won't need it directly).
   - Pick a region close to your users.
2. Once the project is ready, open **SQL Editor** → **New query**.
3. Paste the entire contents of `supabase/schema.sql` and click **Run**.
   This creates the `profiles`, `friendships`, and `locations` tables, sets up
   Row-Level Security policies, and adds a trigger that auto-creates a profile
   row whenever someone signs up.
4. Go to **Authentication → Providers** and confirm **Email** is enabled
   (it is by default).
5. (Optional but recommended for local dev) Go to **Authentication → URL
   Configuration** and disable "Confirm email" temporarily if you want to test
   sign-up without checking an inbox. Re-enable it before going live.
6. Go to **Project Settings → API** and copy:
   - `Project URL`
   - `anon` `public` API key

---

## 3. Local setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.local.example .env.local
# then open .env.local and paste your Supabase URL + anon key

# 3. Run the dev server
npm run dev
```

Open the printed local URL (usually `http://localhost:5173`). You should see
the FamilyTrace login screen.

---

## 4. Try it out

1. Click **Create account**, choose a username (lowercase letters, numbers,
   underscores only — e.g. `sarah_j`), an email, and a password (8+ chars).
2. If email confirmation is enabled, check your inbox and click the link,
   then come back and sign in.
3. You'll land on the **Map** tab. It will be mostly empty — that's expected,
   since friends and live locations come in later milestones.
4. Try the **Settings** tab → toggle **Share my location**. The browser will
   ask for location permission. The toggle state is saved to your Supabase
   `profiles` row (`is_sharing_location`).
5. The **Friends** tab shows an empty state — friend requests are built in
   Milestone 3.

---

## 5. Deploy to Vercel (optional for now)

```bash
npm run build   # sanity-check the production build locally
```

1. Push this repo to GitHub.
2. In Vercel, click **New Project** → import the repo.
3. Vercel auto-detects Vite. Add the same two environment variables
   (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) under
   **Project Settings → Environment Variables**.
4. Deploy. `vercel.json` is already configured with SPA rewrites so client-side
   routing (the `/friends`, `/settings` routes) works correctly.

---

## 6. What's in this milestone

| Area | What's built |
|---|---|
| **Build tooling** | Vite + React 18 + Tailwind CSS, ESLint config |
| **Database** | Full schema (`profiles`, `friendships`, `locations`) + RLS policies, ready for all future milestones |
| **Auth** | Email/password sign up, sign in, password reset, auto-profile creation via DB trigger |
| **App shell** | 3-tab layout (Map / Friends / Settings) with bottom navigation, mobile-first |
| **Map** | Leaflet + OpenStreetMap rendering, shows your own location when sharing is on |
| **Sharing toggle** | Working end-to-end — persists to DB, drives UI status badges |
| **Friends / location data** | UI scaffolded with empty states; real data wired in Milestones 3 & 4 |

---

## 7. Project structure

```
familytrace/
├── public/favicon.svg
├── src/
│   ├── components/
│   │   └── ui/              # StatusBadge, Avatar, Toast, BottomNav
│   ├── pages/                # AuthPage, MapPage, FriendsPage, SettingsPage
│   ├── hooks/                # useAuth, useLocation, useFriends
│   ├── store/                # useAppStore (Zustand)
│   ├── lib/                  # supabase client, constants
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── supabase/schema.sql       # run this in Supabase SQL Editor
├── .env.local.example
├── vercel.json
└── package.json
```

---

## Next milestone

**Milestone 2** isn't separate in this plan — auth + database are already
included here. The next step is **Milestone 3: Friends system** (search,
send/accept/reject requests, realtime notification badge).

Let me know when you're ready to continue.
