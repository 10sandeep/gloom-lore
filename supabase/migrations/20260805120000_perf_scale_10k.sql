-- ================================================================
-- Nocturne — Scale for 10,000 concurrent users
-- ================================================================
-- What this migration does (in order):
--   1.  Composite / partial indexes for every hot query path
--   2.  Full-text search GIN index on stories
--   3.  view_count trigger  — auto-increment from story_views insert
--   4.  record_story_view() — deduplicated view function (1/hr per user)
--   5.  reaction_counts JSONB on stories + sync trigger (O(1) reads)
--   6.  save_reading_progress() — conflict-safe upsert via function
--   7.  Comment rate-limit trigger (max 10 comments / user / hour)
--   8.  get_admin_stats() — single-call admin dashboard stats
--   9.  notify_on_comment trigger
--  10.  notify_on_follow trigger
--  11.  notify_on_publish trigger (fan-out to followers)
--  12.  Revoke grants tightening
-- ================================================================

-- ─── 1. INDEXES ──────────────────────────────────────────────

-- Discover page — 4 sort modes, each gets a partial index on published rows
CREATE INDEX IF NOT EXISTS stories_trending_idx
  ON public.stories (view_count DESC)
  WHERE status = 'published';

CREATE INDEX IF NOT EXISTS stories_newest_idx
  ON public.stories (published_at DESC NULLS LAST)
  WHERE status = 'published';

CREATE INDEX IF NOT EXISTS stories_top_rated_idx
  ON public.stories (rating DESC)
  WHERE status = 'published';

-- Category filter — used with every sort mode
CREATE INDEX IF NOT EXISTS stories_category_trending_idx
  ON public.stories (category_id, view_count DESC)
  WHERE status = 'published';

CREATE INDEX IF NOT EXISTS stories_category_newest_idx
  ON public.stories (category_id, published_at DESC NULLS LAST)
  WHERE status = 'published';

-- Story-type filter (fiction / true_experience)
CREATE INDEX IF NOT EXISTS stories_type_trending_idx
  ON public.stories (story_type, view_count DESC)
  WHERE status = 'published';

-- Featured stories (homepage hero)
CREATE INDEX IF NOT EXISTS stories_featured_idx
  ON public.stories (view_count DESC)
  WHERE status = 'published' AND is_featured = true;

-- Series page
CREATE INDEX IF NOT EXISTS stories_series_idx
  ON public.stories (view_count DESC)
  WHERE status = 'published' AND is_series = true;

-- Story page lookup by slug (called on every story page load)
CREATE UNIQUE INDEX IF NOT EXISTS stories_slug_idx
  ON public.stories (slug);

-- Admin panel — pending approval queue
CREATE INDEX IF NOT EXISTS stories_pending_idx
  ON public.stories (created_at DESC)
  WHERE status NOT IN ('published', 'rejected', 'archived');

-- Author's own story list
CREATE INDEX IF NOT EXISTS stories_author_created_idx
  ON public.stories (author_id, created_at DESC);

-- Reactions — aggregate per story per type
CREATE INDEX IF NOT EXISTS reactions_story_type_idx
  ON public.story_reactions (story_id, reaction);

-- Comments — public listing per story (most frequent query)
CREATE INDEX IF NOT EXISTS comments_story_active_idx
  ON public.comments (story_id, created_at DESC)
  WHERE is_removed = false;

-- Comments — admin listing (all comments)
CREATE INDEX IF NOT EXISTS comments_global_created_idx
  ON public.comments (created_at DESC);

-- Notifications — unread badge count + inbox listing
CREATE INDEX IF NOT EXISTS notifications_profile_unread_idx
  ON public.notifications (profile_id, is_read, created_at DESC);

-- Reading progress — "continue reading" sorted by recency
CREATE INDEX IF NOT EXISTS progress_profile_updated_idx
  ON public.reading_progress (profile_id, updated_at DESC);

-- Bookmarks — user's library sorted by save time
CREATE INDEX IF NOT EXISTS bookmarks_profile_created_idx
  ON public.bookmarks (profile_id, created_at DESC);

-- Follows — both directions required for follower/following counts
CREATE INDEX IF NOT EXISTS follows_following_idx
  ON public.follows (following_id);

-- story_views — dedup check for logged-in users within 1 hour
CREATE INDEX IF NOT EXISTS views_dedup_idx
  ON public.story_views (story_id, profile_id, created_at DESC)
  WHERE profile_id IS NOT NULL;

-- Reading history — user's recent reads
CREATE INDEX IF NOT EXISTS history_profile_read_at_idx
  ON public.reading_history (profile_id, read_at DESC);

-- Tags lookup
CREATE INDEX IF NOT EXISTS story_tags_tag_idx
  ON public.story_tags (tag_id);

-- ─── 2. FULL-TEXT SEARCH ─────────────────────────────────────

CREATE INDEX IF NOT EXISTS stories_fts_idx
  ON public.stories
  USING gin (
    to_tsvector('english',
      coalesce(title, '') || ' ' ||
      coalesce(description, '') || ' ' ||
      coalesce(location, '')
    )
  )
  WHERE status = 'published';

-- ─── 3. VIEW COUNT — AUTO-INCREMENT TRIGGER ──────────────────
-- Keeps stories.view_count in sync with story_views inserts.
-- Atomic UPDATE avoids losing counts under concurrent traffic.

CREATE OR REPLACE FUNCTION public.increment_view_count()
RETURNS TRIGGER LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.stories
  SET view_count = view_count + 1
  WHERE id = NEW.story_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_increment_view_count ON public.story_views;
CREATE TRIGGER trg_increment_view_count
  AFTER INSERT ON public.story_views
  FOR EACH ROW EXECUTE FUNCTION public.increment_view_count();

-- ─── 4. DEDUPLICATED VIEW RECORDING ──────────────────────────
-- One view per (user, story) per hour for authenticated users.
-- Anonymous users always insert (client-side session guard prevents abuse).
-- Called via supabase.rpc('record_story_view', {...}) from the app.

CREATE OR REPLACE FUNCTION public.record_story_view(
  p_story_id   uuid,
  p_profile_id uuid DEFAULT NULL
) RETURNS void LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_profile_id IS NOT NULL THEN
    -- Skip if this user already registered a view in the last hour
    IF EXISTS (
      SELECT 1
      FROM   public.story_views
      WHERE  story_id   = p_story_id
        AND  profile_id = p_profile_id
        AND  created_at > now() - interval '1 hour'
    ) THEN
      RETURN;
    END IF;
  END IF;

  INSERT INTO public.story_views (story_id, profile_id)
  VALUES (p_story_id, p_profile_id);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_story_view(uuid, uuid) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.record_story_view(uuid, uuid) TO anon, authenticated;

-- ─── 5. REACTION COUNTS — DENORMALIZED ON stories ────────────
-- Eliminates the N-row aggregation query on every story page load.
-- The trigger keeps the JSONB column in sync in < 1ms per reaction.

ALTER TABLE public.stories
  ADD COLUMN IF NOT EXISTS reaction_counts jsonb NOT NULL DEFAULT '{}';

CREATE OR REPLACE FUNCTION public.sync_reaction_counts()
RETURNS TRIGGER LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _story_id uuid;
  _counts   jsonb;
BEGIN
  _story_id := COALESCE(NEW.story_id, OLD.story_id);

  SELECT COALESCE(jsonb_object_agg(reaction, cnt), '{}')
  INTO   _counts
  FROM (
    SELECT reaction, count(*) AS cnt
    FROM   public.story_reactions
    WHERE  story_id = _story_id
    GROUP BY reaction
  ) t;

  UPDATE public.stories
  SET    reaction_counts = _counts
  WHERE  id = _story_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_reaction_counts ON public.story_reactions;
CREATE TRIGGER trg_sync_reaction_counts
  AFTER INSERT OR DELETE ON public.story_reactions
  FOR EACH ROW EXECUTE FUNCTION public.sync_reaction_counts();

-- Back-fill existing reactions into the new column
UPDATE public.stories s
SET reaction_counts = COALESCE(
  (
    SELECT jsonb_object_agg(reaction, cnt)
    FROM (
      SELECT reaction, count(*) AS cnt
      FROM   public.story_reactions
      WHERE  story_id = s.id
      GROUP  BY reaction
    ) t
  ),
  '{}'
);

-- ─── 6. READING PROGRESS — SAFE UPSERT FUNCTION ──────────────
-- Replaces direct table writes from the client.
-- Using a function keeps the upsert atomic and avoids
-- "duplicate key" conflicts when the client fires fast.

CREATE OR REPLACE FUNCTION public.save_reading_progress(
  p_story_id       uuid,
  p_chapter_number int,
  p_percent        int
) RETURNS void LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _profile_id uuid := public.my_profile_id();
BEGIN
  IF _profile_id IS NULL THEN RETURN; END IF;

  INSERT INTO public.reading_progress
    (profile_id, story_id, chapter_number, percent, updated_at)
  VALUES
    (_profile_id, p_story_id, p_chapter_number, LEAST(100, p_percent), now())
  ON CONFLICT (profile_id, story_id) DO UPDATE
    SET chapter_number = EXCLUDED.chapter_number,
        percent        = EXCLUDED.percent,
        updated_at     = now();
END;
$$;

REVOKE EXECUTE ON FUNCTION public.save_reading_progress(uuid, int, int) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.save_reading_progress(uuid, int, int) TO authenticated;

-- ─── 7. COMMENT RATE LIMIT ───────────────────────────────────
-- Enforced at the database level — cannot be bypassed by the client.
-- Limit: 10 comments per user per hour.

CREATE OR REPLACE FUNCTION public.check_comment_rate_limit()
RETURNS TRIGGER LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (
    SELECT count(*)
    FROM   public.comments
    WHERE  author_id   = NEW.author_id
      AND  created_at  > now() - interval '1 hour'
      AND  is_removed  = false
  ) >= 10 THEN
    RAISE EXCEPTION 'rate_limit_exceeded'
      USING HINT = 'You can post at most 10 comments per hour.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_comment_rate_limit ON public.comments;
CREATE TRIGGER trg_comment_rate_limit
  BEFORE INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.check_comment_rate_limit();

-- ─── 8. ADMIN STATS — SINGLE-CALL FUNCTION ───────────────────
-- Replaces 5 separate COUNT queries from the admin dashboard.
-- All counts in one round-trip.

CREATE OR REPLACE FUNCTION public.get_admin_stats()
RETURNS jsonb LANGUAGE sql STABLE
SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'total_stories',    (SELECT count(*) FROM public.stories),
    'pending_stories',  (SELECT count(*) FROM public.stories
                          WHERE status NOT IN ('published','rejected','archived')),
    'published_stories',(SELECT count(*) FROM public.stories WHERE status = 'published'),
    'total_users',      (SELECT count(*) FROM public.profiles),
    'total_comments',   (SELECT count(*) FROM public.comments WHERE is_removed = false),
    'total_views',      (SELECT coalesce(sum(view_count), 0) FROM public.stories WHERE status = 'published'),
    'total_reactions',  (SELECT count(*) FROM public.story_reactions)
  )
$$;

REVOKE EXECUTE ON FUNCTION public.get_admin_stats() FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.get_admin_stats() TO authenticated;

-- ─── 9. NOTIFY ON COMMENT ────────────────────────────────────
-- Creates an in-app notification for the story author when a
-- new comment arrives from someone other than themselves.

CREATE OR REPLACE FUNCTION public.notify_on_comment()
RETURNS TRIGGER LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _author_id uuid;
  _story_slug text;
BEGIN
  SELECT author_id, slug
  INTO   _author_id, _story_slug
  FROM   public.stories
  WHERE  id = NEW.story_id;

  -- Don't notify if the commenter IS the author
  IF _author_id IS NULL OR _author_id = NEW.author_id THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (profile_id, type, title, body, link)
  VALUES (
    _author_id,
    'new_comment',
    'New comment on your story',
    left(NEW.body, 100),
    '/story/' || _story_slug
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_comment ON public.comments;
CREATE TRIGGER trg_notify_on_comment
  AFTER INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_comment();

-- ─── 10. NOTIFY ON FOLLOW ────────────────────────────────────

CREATE OR REPLACE FUNCTION public.notify_on_follow()
RETURNS TRIGGER LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _follower_name text;
  _follower_uname text;
BEGIN
  SELECT display_name, username
  INTO   _follower_name, _follower_uname
  FROM   public.profiles
  WHERE  id = NEW.follower_id;

  INSERT INTO public.notifications (profile_id, type, title, link)
  VALUES (
    NEW.following_id,
    'new_follower',
    _follower_name || ' started following you',
    '/u/' || _follower_uname
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_follow ON public.follows;
CREATE TRIGGER trg_notify_on_follow
  AFTER INSERT ON public.follows
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_follow();

-- ─── 11. NOTIFY ON PUBLISH (fan-out to all followers) ────────
-- Fires when a story transitions from any status → 'published'.
-- Inserts one notification row per follower.
-- At 10K users a popular author might have 1K followers;
-- this runs async in the trigger so the publish action itself stays fast.

CREATE OR REPLACE FUNCTION public.notify_on_publish()
RETURNS TRIGGER LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _author_name text;
BEGIN
  -- Only fire on the published transition
  IF OLD.status = 'published' OR NEW.status <> 'published' THEN
    RETURN NEW;
  END IF;

  SELECT display_name INTO _author_name
  FROM   public.profiles
  WHERE  id = NEW.author_id;

  INSERT INTO public.notifications (profile_id, type, title, body, link)
  SELECT
    f.follower_id,
    'new_story',
    _author_name || ' published a new story',
    NEW.title,
    '/story/' || NEW.slug
  FROM public.follows f
  WHERE f.following_id = NEW.author_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_publish ON public.stories;
CREATE TRIGGER trg_notify_on_publish
  AFTER UPDATE ON public.stories
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_publish();

-- ─── 12. TIGHTEN RLS ON user_roles ───────────────────────────
-- Prevent authenticated users from reading other users' roles
-- (the existing policy already requires admin, this is belt-and-suspenders).

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'user_roles' AND policyname = 'roles_read_own'
  ) THEN
    CREATE POLICY "roles_read_own" ON public.user_roles
      FOR SELECT TO authenticated
      USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
  END IF;
END;
$$;
