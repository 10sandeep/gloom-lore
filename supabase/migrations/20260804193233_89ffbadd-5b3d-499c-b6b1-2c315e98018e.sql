
-- ENUMS
CREATE TYPE public.app_role AS ENUM ('admin','moderator','user');
CREATE TYPE public.story_status AS ENUM ('draft','pending','under_review','published','rejected','archived');
CREATE TYPE public.story_type AS ENUM ('fiction','true_experience');
CREATE TYPE public.reaction_type AS ENUM ('terrifying','nightmare_fuel','creepy','disturbing','loved');

CREATE OR REPLACE FUNCTION public.update_updated_at_column() RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql SET search_path = public;

-- PROFILES
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  display_name text NOT NULL,
  bio text,
  avatar_url text,
  is_verified_writer boolean NOT NULL DEFAULT false,
  interests text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_public_read" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ROLES
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
CREATE POLICY "roles_read_own" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','moderator'))
$$;

CREATE OR REPLACE FUNCTION public.my_profile_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.profiles WHERE user_id = auth.uid()
$$;

-- signup trigger
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE base_name text;
BEGIN
  base_name := coalesce(NEW.raw_user_meta_data->>'username', split_part(NEW.email,'@',1), 'reader');
  INSERT INTO public.profiles (user_id, username, display_name)
  VALUES (NEW.id, base_name || '_' || substr(NEW.id::text,1,6),
          coalesce(NEW.raw_user_meta_data->>'display_name', base_name));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- CATEGORIES
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  image_key text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories_public_read" ON public.categories FOR SELECT USING (true);
CREATE POLICY "categories_admin_write" ON public.categories FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- STORIES
CREATE TABLE public.stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text,
  cover_key text,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  status public.story_status NOT NULL DEFAULT 'draft',
  story_type public.story_type NOT NULL DEFAULT 'fiction',
  language text NOT NULL DEFAULT 'en',
  location text,
  event_date date,
  is_anonymous boolean NOT NULL DEFAULT false,
  is_verified boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  is_series boolean NOT NULL DEFAULT false,
  reading_minutes int NOT NULL DEFAULT 5,
  view_count int NOT NULL DEFAULT 0,
  rating numeric(2,1) NOT NULL DEFAULT 0,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX stories_status_idx ON public.stories(status, published_at DESC);
CREATE INDEX stories_author_idx ON public.stories(author_id);
CREATE INDEX stories_category_idx ON public.stories(category_id);
GRANT SELECT ON public.stories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stories TO authenticated;
GRANT ALL ON public.stories TO service_role;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stories_public_read" ON public.stories FOR SELECT USING (status = 'published');
CREATE POLICY "stories_owner_read" ON public.stories FOR SELECT TO authenticated USING (author_id = public.my_profile_id() OR public.is_staff(auth.uid()));
CREATE POLICY "stories_owner_insert" ON public.stories FOR INSERT TO authenticated WITH CHECK (author_id = public.my_profile_id() AND status IN ('draft','pending'));
CREATE POLICY "stories_owner_update" ON public.stories FOR UPDATE TO authenticated USING (author_id = public.my_profile_id()) WITH CHECK (author_id = public.my_profile_id() AND status IN ('draft','pending','archived'));
CREATE POLICY "stories_staff_update" ON public.stories FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "stories_owner_delete" ON public.stories FOR DELETE TO authenticated USING (author_id = public.my_profile_id() OR public.has_role(auth.uid(),'admin'));
CREATE TRIGGER stories_updated BEFORE UPDATE ON public.stories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- CHAPTERS
CREATE TABLE public.chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  chapter_number int NOT NULL,
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  reading_minutes int NOT NULL DEFAULT 5,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (story_id, chapter_number)
);
CREATE INDEX chapters_story_idx ON public.chapters(story_id, chapter_number);
GRANT SELECT ON public.chapters TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chapters TO authenticated;
GRANT ALL ON public.chapters TO service_role;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "chapters_public_read" ON public.chapters FOR SELECT USING (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.status = 'published'));
CREATE POLICY "chapters_owner_all" ON public.chapters FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND (s.author_id = public.my_profile_id() OR public.is_staff(auth.uid()))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.author_id = public.my_profile_id()));
CREATE TRIGGER chapters_updated BEFORE UPDATE ON public.chapters FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- TAGS
CREATE TABLE public.tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL
);
GRANT SELECT ON public.tags TO anon, authenticated;
GRANT INSERT ON public.tags TO authenticated;
GRANT ALL ON public.tags TO service_role;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tags_public_read" ON public.tags FOR SELECT USING (true);
CREATE POLICY "tags_auth_insert" ON public.tags FOR INSERT TO authenticated WITH CHECK (true);

CREATE TABLE public.story_tags (
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (story_id, tag_id)
);
GRANT SELECT ON public.story_tags TO anon, authenticated;
GRANT INSERT, DELETE ON public.story_tags TO authenticated;
GRANT ALL ON public.story_tags TO service_role;
ALTER TABLE public.story_tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "story_tags_public_read" ON public.story_tags FOR SELECT USING (true);
CREATE POLICY "story_tags_owner_write" ON public.story_tags FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.author_id = public.my_profile_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.author_id = public.my_profile_id()));

CREATE TABLE public.story_categories (
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  PRIMARY KEY (story_id, category_id)
);
GRANT SELECT ON public.story_categories TO anon, authenticated;
GRANT INSERT, DELETE ON public.story_categories TO authenticated;
GRANT ALL ON public.story_categories TO service_role;
ALTER TABLE public.story_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "story_categories_public_read" ON public.story_categories FOR SELECT USING (true);
CREATE POLICY "story_categories_owner_write" ON public.story_categories FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.author_id = public.my_profile_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.author_id = public.my_profile_id()));

-- COMMENTS
CREATE TABLE public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL,
  is_removed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX comments_story_idx ON public.comments(story_id, created_at DESC);
GRANT SELECT ON public.comments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.comments TO authenticated;
GRANT ALL ON public.comments TO service_role;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "comments_public_read" ON public.comments FOR SELECT USING (is_removed = false);
CREATE POLICY "comments_insert_own" ON public.comments FOR INSERT TO authenticated WITH CHECK (author_id = public.my_profile_id());
CREATE POLICY "comments_update_own" ON public.comments FOR UPDATE TO authenticated USING (author_id = public.my_profile_id() OR public.is_staff(auth.uid())) WITH CHECK (true);
CREATE POLICY "comments_delete_own" ON public.comments FOR DELETE TO authenticated USING (author_id = public.my_profile_id() OR public.is_staff(auth.uid()));
CREATE TRIGGER comments_updated BEFORE UPDATE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.comment_likes (
  comment_id uuid NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (comment_id, profile_id)
);
GRANT SELECT ON public.comment_likes TO anon, authenticated;
GRANT INSERT, DELETE ON public.comment_likes TO authenticated;
GRANT ALL ON public.comment_likes TO service_role;
ALTER TABLE public.comment_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "comment_likes_read" ON public.comment_likes FOR SELECT USING (true);
CREATE POLICY "comment_likes_write_own" ON public.comment_likes FOR ALL TO authenticated USING (profile_id = public.my_profile_id()) WITH CHECK (profile_id = public.my_profile_id());

-- REACTIONS
CREATE TABLE public.story_reactions (
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reaction public.reaction_type NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, profile_id, reaction)
);
GRANT SELECT ON public.story_reactions TO anon, authenticated;
GRANT INSERT, DELETE ON public.story_reactions TO authenticated;
GRANT ALL ON public.story_reactions TO service_role;
ALTER TABLE public.story_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reactions_read" ON public.story_reactions FOR SELECT USING (true);
CREATE POLICY "reactions_write_own" ON public.story_reactions FOR ALL TO authenticated USING (profile_id = public.my_profile_id()) WITH CHECK (profile_id = public.my_profile_id());

-- BOOKMARKS + LISTS
CREATE TABLE public.bookmarks (
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, story_id)
);
GRANT SELECT, INSERT, DELETE ON public.bookmarks TO authenticated;
GRANT ALL ON public.bookmarks TO service_role;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bookmarks_own" ON public.bookmarks FOR ALL TO authenticated USING (profile_id = public.my_profile_id()) WITH CHECK (profile_id = public.my_profile_id());

CREATE TABLE public.reading_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  is_public boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.reading_lists TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reading_lists TO authenticated;
GRANT ALL ON public.reading_lists TO service_role;
ALTER TABLE public.reading_lists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lists_public_read" ON public.reading_lists FOR SELECT USING (is_public = true);
CREATE POLICY "lists_own" ON public.reading_lists FOR ALL TO authenticated USING (profile_id = public.my_profile_id()) WITH CHECK (profile_id = public.my_profile_id());

CREATE TABLE public.reading_list_items (
  list_id uuid NOT NULL REFERENCES public.reading_lists(id) ON DELETE CASCADE,
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (list_id, story_id)
);
GRANT SELECT ON public.reading_list_items TO anon, authenticated;
GRANT INSERT, DELETE ON public.reading_list_items TO authenticated;
GRANT ALL ON public.reading_list_items TO service_role;
ALTER TABLE public.reading_list_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "list_items_read" ON public.reading_list_items FOR SELECT USING (EXISTS (SELECT 1 FROM public.reading_lists l WHERE l.id = list_id AND (l.is_public OR l.profile_id = public.my_profile_id())));
CREATE POLICY "list_items_own" ON public.reading_list_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.reading_lists l WHERE l.id = list_id AND l.profile_id = public.my_profile_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.reading_lists l WHERE l.id = list_id AND l.profile_id = public.my_profile_id()));

-- FOLLOWS
CREATE TABLE public.follows (
  follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);
GRANT SELECT ON public.follows TO anon, authenticated;
GRANT INSERT, DELETE ON public.follows TO authenticated;
GRANT ALL ON public.follows TO service_role;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "follows_read" ON public.follows FOR SELECT USING (true);
CREATE POLICY "follows_own" ON public.follows FOR ALL TO authenticated USING (follower_id = public.my_profile_id()) WITH CHECK (follower_id = public.my_profile_id());

-- PROGRESS / HISTORY / VIEWS
CREATE TABLE public.reading_progress (
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  chapter_number int NOT NULL DEFAULT 1,
  percent int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, story_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reading_progress TO authenticated;
GRANT ALL ON public.reading_progress TO service_role;
ALTER TABLE public.reading_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "progress_own" ON public.reading_progress FOR ALL TO authenticated USING (profile_id = public.my_profile_id()) WITH CHECK (profile_id = public.my_profile_id());

CREATE TABLE public.reading_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reading_history_profile_idx ON public.reading_history(profile_id, read_at DESC);
GRANT SELECT, INSERT, DELETE ON public.reading_history TO authenticated;
GRANT ALL ON public.reading_history TO service_role;
ALTER TABLE public.reading_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "history_own" ON public.reading_history FOR ALL TO authenticated USING (profile_id = public.my_profile_id()) WITH CHECK (profile_id = public.my_profile_id());

CREATE TABLE public.story_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX story_views_story_idx ON public.story_views(story_id, created_at DESC);
GRANT INSERT ON public.story_views TO anon, authenticated;
GRANT SELECT ON public.story_views TO authenticated;
GRANT ALL ON public.story_views TO service_role;
ALTER TABLE public.story_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY "views_insert" ON public.story_views FOR INSERT WITH CHECK (true);
CREATE POLICY "views_staff_read" ON public.story_views FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));

-- NOTIFICATIONS
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  link text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_profile_idx ON public.notifications(profile_id, created_at DESC);
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notifications_own" ON public.notifications FOR SELECT TO authenticated USING (profile_id = public.my_profile_id());
CREATE POLICY "notifications_update_own" ON public.notifications FOR UPDATE TO authenticated USING (profile_id = public.my_profile_id()) WITH CHECK (profile_id = public.my_profile_id());
CREATE POLICY "notifications_delete_own" ON public.notifications FOR DELETE TO authenticated USING (profile_id = public.my_profile_id());

-- REPORTS
CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  story_id uuid REFERENCES public.stories(id) ON DELETE CASCADE,
  comment_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
  reason text NOT NULL,
  details text,
  status text NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.reports TO authenticated;
GRANT SELECT, UPDATE ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reports_insert_own" ON public.reports FOR INSERT TO authenticated WITH CHECK (reporter_id = public.my_profile_id());
CREATE POLICY "reports_staff_read" ON public.reports FOR SELECT TO authenticated USING (public.is_staff(auth.uid()) OR reporter_id = public.my_profile_id());
CREATE POLICY "reports_staff_update" ON public.reports FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- SEED CATEGORIES
INSERT INTO public.categories (slug, name, description, image_key, sort_order) VALUES
 ('true-encounters','True Encounters','Experiences readers swear really happened.','train',1),
 ('paranormal','Paranormal','Things that move when nobody is watching.','hostel',2),
 ('indian-folklore','Indian Folklore','Old names whispered in older tongues.','village',3),
 ('haunted-places','Haunted Places','Addresses that keep their tenants.','banyan',4),
 ('psychological-horror','Psychological Horror','The house was never the problem.','hostel',5),
 ('urban-legends','Urban Legends','Everyone knows someone it happened to.','platform',6),
 ('village-horror','Village Horror','No streetlights. No signal. No help.','village',7),
 ('hostel-stories','Hostel Stories','Room 217 is still not allotted.','hostel',8),
 ('train-stories','Train Stories','The last coach is always empty.','train',9),
 ('short-horror','Short Horror','Under ten minutes. Longer nights.','forest',10),
 ('supernatural','Supernatural','Rules older than the ones you know.','forest',11),
 ('mystery','Mystery','Some doors were locked from the inside.','banyan',12);

-- SEED WRITERS
INSERT INTO public.profiles (id, username, display_name, bio, is_verified_writer) VALUES
 ('11111111-1111-4111-8111-111111111111','arjunsen','Arjun Sen','Railway clerk turned chronicler of things that ride at night. Kolkata.',true),
 ('22222222-2222-4222-8222-222222222222','meherkaul','Meher Kaul','Writes slow horror about houses, mothers and memory. Srinagar.',true),
 ('33333333-3333-4333-8333-333333333333','ranadeep','Ranadeep Mishra','Folklore collector. Odisha. Records what elders refuse to repeat twice.',true),
 ('44444444-4444-4444-8444-444444444444','nightwarden','Night Warden','Hostel warden for nineteen years. Anonymous by choice.',false);

-- SEED STORIES
INSERT INTO public.stories (slug,title,description,cover_key,author_id,category_id,status,story_type,location,reading_minutes,view_count,rating,is_featured,is_series,published_at) VALUES
('the-last-train-to-howrah','The Last Train to Howrah','The 1:40 local does not appear on any timetable. It stops anyway, and it always has one empty seat.','train','11111111-1111-4111-8111-111111111111',(SELECT id FROM public.categories WHERE slug='true-encounters'),'published','true_experience','Howrah, West Bengal',12,48213,4.9,true,false,now() - interval '2 days'),
('the-house-beyond-the-banyan-tree','The House Beyond the Banyan Tree','My grandmother left me a house, a key, and one instruction: never answer the door before sunrise.','banyan','22222222-2222-4222-8222-222222222222',(SELECT id FROM public.categories WHERE slug='haunted-places'),'published','fiction','Kalimpong, West Bengal',21,39118,4.8,true,true,now() - interval '5 days'),
('hostel-room-217','Hostel Room 217','I stopped sleeping in that room after the third night. The warden was not surprised.','hostel','44444444-4444-4444-8444-444444444444',(SELECT id FROM public.categories WHERE slug='hostel-stories'),'published','true_experience','Bhubaneswar, Odisha',9,27540,4.7,false,false,now() - interval '9 days'),
('the-oil-lamp-of-kendrapara','The Oil Lamp of Kendrapara','In our village, the lamp is lit at dusk. Nobody has ever admitted to lighting it.','village','33333333-3333-4333-8333-333333333333',(SELECT id FROM public.categories WHERE slug='indian-folklore'),'published','fiction','Kendrapara, Odisha',14,18904,4.6,false,false,now() - interval '12 days'),
('what-walks-above-the-treeline','What Walks Above the Treeline','Four of us went up. The fifth set of footprints started on the second night.','forest','22222222-2222-4222-8222-222222222222',(SELECT id FROM public.categories WHERE slug='supernatural'),'published','fiction','Har Ki Dun, Uttarakhand',17,22461,4.8,false,false,now() - interval '16 days'),
('khandagiri-at-midnight','Khandagiri at Midnight','We climbed the caves on a dare. Something counted us on the way down, and got it wrong.','forest','33333333-3333-4333-8333-333333333333',(SELECT id FROM public.categories WHERE slug='true-encounters'),'published','true_experience','Khandagiri, Bhubaneswar',8,15320,4.5,false,false,now() - interval '20 days'),
('the-platform-that-was-not-there','The Platform That Was Not There','Station 7B was decommissioned in 1974. My phone still offers it as a stop.','platform','11111111-1111-4111-8111-111111111111',(SELECT id FROM public.categories WHERE slug='urban-legends'),'published','fiction','Kharagpur, West Bengal',11,20874,4.7,false,false,now() - interval '25 days'),
('the-tenant-on-the-third-floor','The Tenant on the Third Floor','The flat has been empty for six years. The electricity bill says otherwise.','hostel','22222222-2222-4222-8222-222222222222',(SELECT id FROM public.categories WHERE slug='psychological-horror'),'published','fiction','Pune, Maharashtra',13,12908,4.4,false,false,now() - interval '30 days');

-- SEED CHAPTERS
INSERT INTO public.chapters (story_id, chapter_number, title, content, reading_minutes)
SELECT s.id, 1, 'The 1:40 Local',
E'The last train to Howrah leaves at 1:40 in the morning, and it does not exist.\n\nI worked the night shift at the signal cabin for eleven years. In that time I learned the timetable the way other men learn prayer — by repetition, until the words stop meaning anything and become a kind of shelter. There is no 1:40. There has never been a 1:40.\n\nThe first time I saw it, I assumed a goods train had been rerouted. The headlamp came around the bend too low, too yellow, the colour of an oil flame rather than electric light. It slowed. It stopped. The doors did not open so much as they were already open, and had always been.\n\nI counted seventeen passengers. Every one of them was seated. Every one of them was facing the window on my side.\n\nNone of them were looking out.',
12 FROM public.stories s WHERE s.slug='the-last-train-to-howrah';

INSERT INTO public.chapters (story_id, chapter_number, title, content, reading_minutes)
SELECT s.id, n, 'Chapter ' || n,
E'The banyan had been there before the house, before the road, before the family that built both.\n\nMy grandmother used to say the tree was a tenant we had failed to evict, and that the polite thing — the only safe thing — was to keep paying it rent in small courtesies: a lamp at the base on Thursdays, no iron nails in the trunk, and never, under any circumstance, answering the front door before sunrise.\n\nI kept the first two. I want that on record.',
6 FROM public.stories s, generate_series(1,12) n WHERE s.slug='the-house-beyond-the-banyan-tree';

INSERT INTO public.chapters (story_id, chapter_number, title, content, reading_minutes)
SELECT s.id, 1, s.title,
E'I stopped sleeping in that room after the third night.\n\nThe first night, it was the cupboard door. The second, it was the sound of someone folding clothes at two in the morning — that specific, patient rasp of cotton being smoothed flat. The third night I woke up because someone had folded my blanket over me. Tightly. Corners tucked, the way my mother did it when I was six, seven hundred kilometres away and eleven years in the past.\n\nWhen I told the warden, he did not ask which room. He asked which bed.',
9 FROM public.stories s WHERE s.slug='hostel-room-217';

INSERT INTO public.chapters (story_id, chapter_number, title, content, reading_minutes)
SELECT s.id, 1, s.title,
E'Every story in this village begins the same way: it was almost dark, and someone was walking home alone.\n\nMine begins with the lamp. A clay lamp at the boundary stone, lit every evening at dusk for as long as anyone can remember. In forty years, nobody in Kendrapara has ever admitted to lighting it. Not once. Not to me, not to the block officer, not to the young man from the newspaper who stayed three nights and left on the second.\n\nI asked my father about it, near the end. He said: the lamp is not for us to light. It is for us to make sure never goes out.',
14 FROM public.stories s WHERE s.slug='the-oil-lamp-of-kendrapara';

INSERT INTO public.chapters (story_id, chapter_number, title, content, reading_minutes)
SELECT s.id, 1, s.title, E'Four of us went up.\n\nThe fifth set of footprints started on the second night, twenty metres above our camp, in snow no one had crossed. They came down towards the tents, stopped, and then continued in a perfect circle — nine and a half times around us — before heading back up.\n\nWe counted the circuits three times, because it mattered to us, absurdly, whether it was nine or ten. It was nine and a half. Whatever made them had stopped facing the tent I was sleeping in.',
17 FROM public.stories s WHERE s.slug='what-walks-above-the-treeline';

INSERT INTO public.chapters (story_id, chapter_number, title, content, reading_minutes)
SELECT s.id, 1, s.title, E'We climbed the caves on a dare, six of us, torches out to save battery.\n\nOn the way down, a voice from somewhere below us began counting. One. Two. Three. Unhurried, patient, in Odia, in the tone of a schoolteacher taking attendance.\n\nIt reached seven.\n\nThere were six of us.',
8 FROM public.stories s WHERE s.slug='khandagiri-at-midnight';

INSERT INTO public.chapters (story_id, chapter_number, title, content, reading_minutes)
SELECT s.id, 1, s.title, E'Station 7B was decommissioned in 1974, three years before I was born.\n\nMy phone still offers it as a stop. Not always — only after midnight, and only when I am travelling alone. It sits in the list between two real stations, in the same font, with the same estimated arrival, as though the software knows something the railway board has agreed to forget.\n\nLast Tuesday, I tapped it.',
11 FROM public.stories s WHERE s.slug='the-platform-that-was-not-there';

INSERT INTO public.chapters (story_id, chapter_number, title, content, reading_minutes)
SELECT s.id, 1, s.title, E'The flat on the third floor has been empty for six years.\n\nThe electricity bill says otherwise. Two hundred and forty units last month — a fan, a light, and something that runs continuously, day and night, drawing a steady low load the meter reader described to me, without any particular concern, as "like a fridge, but warmer".',
13 FROM public.stories s WHERE s.slug='the-tenant-on-the-third-floor';

-- SEED TAGS
INSERT INTO public.tags (slug,name) VALUES ('railway','railway'),('hostel','hostel'),('village','village'),('folklore','folklore'),('himalaya','himalaya'),('odisha','odisha'),('bengal','bengal'),('slow-burn','slow burn');
