-- ================================================================
-- Security and publishing fixes
-- ================================================================
-- Guard triggers below are deliberately SECURITY INVOKER: current_user is
-- 'authenticated' for direct client writes, but the function owner when a
-- SECURITY DEFINER trigger (view counts, reaction counts) does the write.

-- ─── 1. Admin stats: staff only ──────────────────────────────
CREATE OR REPLACE FUNCTION public.get_admin_stats()
RETURNS jsonb LANGUAGE plpgsql STABLE
SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT coalesce(public.is_staff(auth.uid()), false) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  RETURN jsonb_build_object(
    'total_stories',    (SELECT count(*) FROM public.stories),
    'pending_stories',  (SELECT count(*) FROM public.stories
                          WHERE status NOT IN ('published','rejected','archived')),
    'published_stories',(SELECT count(*) FROM public.stories WHERE status = 'published'),
    'total_users',      (SELECT count(*) FROM public.profiles),
    'total_comments',   (SELECT count(*) FROM public.comments WHERE is_removed = false),
    'total_views',      (SELECT coalesce(sum(view_count), 0) FROM public.stories WHERE status = 'published'),
    'total_reactions',  (SELECT count(*) FROM public.story_reactions)
  );
END;
$$;

-- ─── 2. Profiles: only admins grant verification ─────────────
CREATE OR REPLACE FUNCTION public.guard_profile_columns()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated')
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.is_verified_writer := false;
    ELSE
      NEW.is_verified_writer := OLD.is_verified_writer;
      NEW.user_id := OLD.user_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_columns ON public.profiles;
CREATE TRIGGER trg_guard_profile_columns
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_columns();

DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;
CREATE POLICY "profiles_admin_update" ON public.profiles FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ─── 3. Anonymous stories: keep the real author private ──────
-- stories.author_id is the PUBLIC byline. For anonymous stories it points at
-- a shared "Anonymous" profile. story_owners holds the real author and is
-- readable only by that author and staff.
INSERT INTO public.profiles (id, username, display_name)
VALUES ('00000000-0000-4000-8000-000000000001', 'anonymous', 'Anonymous')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE public.story_owners (
  story_id   uuid PRIMARY KEY REFERENCES public.stories(id)
             ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE
);
CREATE INDEX story_owners_profile_idx ON public.story_owners(profile_id);
ALTER TABLE public.story_owners ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.story_owners FROM anon, authenticated;
GRANT SELECT ON public.story_owners TO authenticated;
GRANT ALL ON public.story_owners TO service_role;
CREATE POLICY "story_owners_read" ON public.story_owners FOR SELECT TO authenticated
  USING (profile_id = public.my_profile_id() OR public.is_staff(auth.uid()));

INSERT INTO public.story_owners (story_id, profile_id)
SELECT id, author_id FROM public.stories;

-- Deleting an account previously deleted its stories through author_id.
-- Anonymous stories no longer point at the account, so do it here.
CREATE OR REPLACE FUNCTION public.delete_owned_stories()
RETURNS trigger LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.stories
  WHERE id IN (SELECT story_id FROM public.story_owners WHERE profile_id = OLD.id);
  RETURN OLD;
END;
$$;
CREATE TRIGGER trg_delete_owned_stories
  BEFORE DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.delete_owned_stories();

UPDATE public.stories SET author_id = '00000000-0000-4000-8000-000000000001'
WHERE is_anonymous;

CREATE OR REPLACE FUNCTION public.set_story_byline()
RETURNS trigger LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _owner uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL
       AND NEW.author_id IS DISTINCT FROM public.my_profile_id() THEN
      RAISE EXCEPTION 'author_id must be your own profile' USING ERRCODE = '42501';
    END IF;
    _owner := NEW.author_id;
    INSERT INTO public.story_owners (story_id, profile_id) VALUES (NEW.id, _owner);
  ELSE
    NEW.id := OLD.id;
    SELECT profile_id INTO _owner FROM public.story_owners WHERE story_id = OLD.id;
  END IF;

  NEW.author_id := CASE
    WHEN NEW.is_anonymous THEN '00000000-0000-4000-8000-000000000001'::uuid
    ELSE coalesce(_owner, OLD.author_id)
  END;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_set_story_byline
  BEFORE INSERT OR UPDATE ON public.stories
  FOR EACH ROW EXECUTE FUNCTION public.set_story_byline();

-- Ownership policies now use story_owners instead of the public byline.
DROP POLICY "stories_owner_read" ON public.stories;
CREATE POLICY "stories_owner_read" ON public.stories FOR SELECT TO authenticated
  USING (id IN (SELECT o.story_id FROM public.story_owners o WHERE o.profile_id = public.my_profile_id())
         OR public.is_staff(auth.uid()));

-- trg_set_story_byline has already verified the author at this point.
DROP POLICY "stories_owner_insert" ON public.stories;
CREATE POLICY "stories_owner_insert" ON public.stories FOR INSERT TO authenticated
  WITH CHECK ((author_id = public.my_profile_id() OR is_anonymous)
              AND status IN ('draft','pending'));

DROP POLICY "stories_owner_update" ON public.stories;
CREATE POLICY "stories_owner_update" ON public.stories FOR UPDATE TO authenticated
  USING (id IN (SELECT o.story_id FROM public.story_owners o WHERE o.profile_id = public.my_profile_id()))
  WITH CHECK (id IN (SELECT o.story_id FROM public.story_owners o WHERE o.profile_id = public.my_profile_id())
              AND status IN ('draft','pending','archived'));

DROP POLICY "stories_owner_delete" ON public.stories;
CREATE POLICY "stories_owner_delete" ON public.stories FOR DELETE TO authenticated
  USING (id IN (SELECT o.story_id FROM public.story_owners o WHERE o.profile_id = public.my_profile_id())
         OR public.has_role(auth.uid(), 'admin'));

DROP POLICY "chapters_owner_all" ON public.chapters;
CREATE POLICY "chapters_owner_all" ON public.chapters FOR ALL TO authenticated
  USING (story_id IN (SELECT o.story_id FROM public.story_owners o WHERE o.profile_id = public.my_profile_id())
         OR public.is_staff(auth.uid()))
  WITH CHECK (story_id IN (SELECT o.story_id FROM public.story_owners o WHERE o.profile_id = public.my_profile_id()));

DROP POLICY "story_tags_owner_write" ON public.story_tags;
CREATE POLICY "story_tags_owner_write" ON public.story_tags FOR ALL TO authenticated
  USING (story_id IN (SELECT o.story_id FROM public.story_owners o WHERE o.profile_id = public.my_profile_id()))
  WITH CHECK (story_id IN (SELECT o.story_id FROM public.story_owners o WHERE o.profile_id = public.my_profile_id()));

DROP POLICY "story_categories_owner_write" ON public.story_categories;
CREATE POLICY "story_categories_owner_write" ON public.story_categories FOR ALL TO authenticated
  USING (story_id IN (SELECT o.story_id FROM public.story_owners o WHERE o.profile_id = public.my_profile_id()))
  WITH CHECK (story_id IN (SELECT o.story_id FROM public.story_owners o WHERE o.profile_id = public.my_profile_id()));

-- Comment notifications go to the real author.
CREATE OR REPLACE FUNCTION public.notify_on_comment()
RETURNS TRIGGER LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _owner_id uuid;
  _story_slug text;
BEGIN
  SELECT o.profile_id, s.slug INTO _owner_id, _story_slug
  FROM public.stories s JOIN public.story_owners o ON o.story_id = s.id
  WHERE s.id = NEW.story_id;

  IF _owner_id IS NULL OR _owner_id = NEW.author_id THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (profile_id, type, title, body, link)
  VALUES (_owner_id, 'new_comment', 'New comment on your story',
          left(NEW.body, 100), '/story/' || _story_slug);
  RETURN NEW;
END;
$$;

-- Telling followers about an anonymous story would reveal its author.
CREATE OR REPLACE FUNCTION public.notify_on_publish()
RETURNS TRIGGER LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _author_name text;
BEGIN
  IF OLD.status = 'published' OR NEW.status <> 'published' OR NEW.is_anonymous THEN
    RETURN NEW;
  END IF;

  SELECT display_name INTO _author_name FROM public.profiles WHERE id = NEW.author_id;

  INSERT INTO public.notifications (profile_id, type, title, body, link)
  SELECT f.follower_id, 'new_story', _author_name || ' published a new story',
         NEW.title, '/story/' || NEW.slug
  FROM public.follows f
  WHERE f.following_id = NEW.author_id;
  RETURN NEW;
END;
$$;

-- ─── 4. Stories: staff-only columns and published_at ─────────
CREATE OR REPLACE FUNCTION public.guard_story_columns()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated')
     AND NOT public.is_staff(auth.uid()) THEN
    IF TG_OP = 'INSERT' THEN
      NEW.is_featured := false;
      NEW.is_verified := false;
      NEW.view_count := 0;
      NEW.rating := 0;
      NEW.reaction_counts := '{}';
      NEW.published_at := NULL;
    ELSE
      NEW.is_featured := OLD.is_featured;
      NEW.is_verified := OLD.is_verified;
      NEW.view_count := OLD.view_count;
      NEW.rating := OLD.rating;
      NEW.reaction_counts := OLD.reaction_counts;
      NEW.published_at := OLD.published_at;
    END IF;
  END IF;

  IF NEW.status = 'published' AND NEW.published_at IS NULL THEN
    NEW.published_at := now();
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_guard_story_columns
  BEFORE INSERT OR UPDATE ON public.stories
  FOR EACH ROW EXECUTE FUNCTION public.guard_story_columns();

UPDATE public.stories SET published_at = created_at
WHERE status = 'published' AND published_at IS NULL;

-- ─── 5. View counts: only through record_story_view() ────────
REVOKE INSERT ON public.story_views FROM anon, authenticated;
DROP POLICY IF EXISTS "views_insert" ON public.story_views;

-- p_profile_id is kept for API compatibility but ignored: the viewer comes
-- from the session, so the hourly limit cannot be dodged with fake ids.
CREATE OR REPLACE FUNCTION public.record_story_view(
  p_story_id   uuid,
  p_profile_id uuid DEFAULT NULL
) RETURNS void LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _viewer uuid := public.my_profile_id();
BEGIN
  IF _viewer IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.story_views
    WHERE story_id = p_story_id AND profile_id = _viewer
      AND created_at > now() - interval '1 hour'
  ) THEN
    RETURN;
  END IF;
  INSERT INTO public.story_views (story_id, profile_id) VALUES (p_story_id, _viewer);
END;
$$;

-- ─── 6. Comment moderation ───────────────────────────────────
-- Staff must be able to see removed comments, both to restore them and
-- because Postgres checks read access on the row an UPDATE produces.
CREATE POLICY "comments_staff_read" ON public.comments FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()));

CREATE OR REPLACE FUNCTION public.guard_comment_columns()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    NEW.author_id := OLD.author_id;
    NEW.story_id := OLD.story_id;
    IF NOT public.is_staff(auth.uid()) THEN
      NEW.is_removed := OLD.is_removed;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_guard_comment_columns
  BEFORE UPDATE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.guard_comment_columns();

-- ─── 7. Full-text search column used by the Discover page ────
DROP INDEX IF EXISTS public.stories_fts_idx;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS fts tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english'::regconfig,
      coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(location, ''))
  ) STORED;
CREATE INDEX stories_fts_idx ON public.stories USING gin (fts);

-- ─── 8. Cover image bucket ───────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('story-covers', 'story-covers', true, 8388608,
        ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "story_covers_auth_upload" ON storage.objects;
CREATE POLICY "story_covers_auth_upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'story-covers');
