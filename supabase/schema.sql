-- ============================================================
-- FamilyTrace — Supabase database schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- ============================================================


-- ─── Enable UUID extension (already on by default in Supabase) ────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";


-- ─── Table: profiles ─────────────────────────────────────────────────────────
-- One row per user; extends auth.users via trigger.
-- Public to authenticated users who share a friendship (enforced by RLS).

CREATE TABLE IF NOT EXISTS public.profiles (
  id                   UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username             TEXT NOT NULL UNIQUE,
  display_name         TEXT NOT NULL,
  avatar_url           TEXT,
  is_sharing_location  BOOLEAN NOT NULL DEFAULT false,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enforce username format: lowercase letters, digits, underscores, 3–30 chars
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_username_format
  CHECK (username ~ '^[a-z0-9_]{3,30}$');


-- ─── Table: friendships ──────────────────────────────────────────────────────
-- Single row per pair; status tracks the lifecycle.
-- Unique constraint prevents duplicate pairs regardless of who sent the request.

CREATE TABLE IF NOT EXISTS public.friendships (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  requester_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  addressee_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status        TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'accepted', 'rejected', 'blocked')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Prevent A→B and B→A existing simultaneously
  CONSTRAINT friendships_no_self_reference CHECK (requester_id <> addressee_id),
  CONSTRAINT friendships_unique_pair
    UNIQUE (
      LEAST(requester_id::text, addressee_id::text)::uuid,
      GREATEST(requester_id::text, addressee_id::text)::uuid
    )
);

CREATE INDEX IF NOT EXISTS idx_friendships_requester ON public.friendships(requester_id);
CREATE INDEX IF NOT EXISTS idx_friendships_addressee ON public.friendships(addressee_id);
CREATE INDEX IF NOT EXISTS idx_friendships_status    ON public.friendships(status);


-- ─── Table: locations ────────────────────────────────────────────────────────
-- EXACTLY ONE row per user (enforced by the PRIMARY KEY on user_id).
-- App uses UPSERT (ON CONFLICT user_id DO UPDATE) so history is never stored.

CREATE TABLE IF NOT EXISTS public.locations (
  user_id      UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  latitude     DOUBLE PRECISION NOT NULL,
  longitude    DOUBLE PRECISION NOT NULL,
  accuracy     DOUBLE PRECISION,           -- metres; can be null if unavailable
  recorded_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ─── Trigger: auto-create profile on user signup ─────────────────────────────
-- When Supabase creates a row in auth.users, this trigger immediately creates
-- the corresponding profiles row using the metadata passed at signup.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER           -- runs as postgres, not the invoking user
SET search_path = public   -- prevents search_path injection
AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name)
  VALUES (
    NEW.id,
    -- Fall back to a sanitised email prefix if username wasn't provided
    COALESCE(
      NEW.raw_user_meta_data->>'username',
      LOWER(REGEXP_REPLACE(SPLIT_PART(NEW.email, '@', 1), '[^a-z0-9_]', '_', 'g'))
    ),
    COALESCE(
      NEW.raw_user_meta_data->>'display_name',
      NEW.raw_user_meta_data->>'username',
      SPLIT_PART(NEW.email, '@', 1)
    )
  )
  ON CONFLICT (id) DO NOTHING;   -- idempotent: safe to replay
  RETURN NEW;
END;
$$;

-- Drop + recreate the trigger so this script is re-runnable
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();


-- ─── Trigger: auto-update updated_at columns ─────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_updated_at    ON public.profiles;
DROP TRIGGER IF EXISTS friendships_updated_at ON public.friendships;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER friendships_updated_at
  BEFORE UPDATE ON public.friendships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ============================================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================================

ALTER TABLE public.profiles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations   ENABLE ROW LEVEL SECURITY;


-- ─── profiles RLS ─────────────────────────────────────────────────────────────

-- Any authenticated user can read their OWN profile
CREATE POLICY "profiles: read own"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Any authenticated user can read a profile IF they share an accepted friendship
CREATE POLICY "profiles: read friends"
  ON public.profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.friendships f
      WHERE f.status = 'accepted'
        AND (
          (f.requester_id = auth.uid() AND f.addressee_id = id)
          OR
          (f.addressee_id = auth.uid() AND f.requester_id = id)
        )
    )
  );

-- Users can only update their own profile
CREATE POLICY "profiles: update own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);


-- ─── friendships RLS ──────────────────────────────────────────────────────────

-- Users can see friendship rows they're part of
CREATE POLICY "friendships: read own"
  ON public.friendships FOR SELECT
  USING (auth.uid() = requester_id OR auth.uid() = addressee_id);

-- Only the requester can INSERT (send a request)
CREATE POLICY "friendships: insert as requester"
  ON public.friendships FOR INSERT
  WITH CHECK (auth.uid() = requester_id);

-- Only the addressee can UPDATE status (accept / reject)
-- The requester can also update to cancel (set status = 'rejected' on own pending row)
CREATE POLICY "friendships: update"
  ON public.friendships FOR UPDATE
  USING (auth.uid() = requester_id OR auth.uid() = addressee_id);

-- Either party can delete (unfriend)
CREATE POLICY "friendships: delete"
  ON public.friendships FOR DELETE
  USING (auth.uid() = requester_id OR auth.uid() = addressee_id);


-- ─── locations RLS ────────────────────────────────────────────────────────────

-- A user can always read and write their own location row
CREATE POLICY "locations: read own"
  ON public.locations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "locations: upsert own"
  ON public.locations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "locations: update own"
  ON public.locations FOR UPDATE
  USING (auth.uid() = user_id);

-- A user can read a FRIEND's location only if:
--  1. An accepted friendship exists between them
--  2. The friend has is_sharing_location = true
CREATE POLICY "locations: read friends who share"
  ON public.locations FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.friendships f
      JOIN public.profiles p ON p.id = locations.user_id
      WHERE f.status = 'accepted'
        AND p.is_sharing_location = true
        AND (
          (f.requester_id = auth.uid() AND f.addressee_id = locations.user_id)
          OR
          (f.addressee_id = auth.uid() AND f.requester_id = locations.user_id)
        )
    )
  );


-- ─── Grant usage to the anon and authenticated roles ─────────────────────────
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL   ON public.profiles    TO authenticated;
GRANT ALL   ON public.friendships TO authenticated;
GRANT ALL   ON public.locations   TO authenticated;
-- anon role gets no data access — all queries must be authenticated
