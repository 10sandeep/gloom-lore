import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type StoryType = Database["public"]["Enums"]["story_type"];

export type StoryRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  cover_key: string | null;
  status: string;
  story_type: string;
  language: string;
  location: string | null;
  reading_minutes: number;
  view_count: number;
  rating: number;
  reaction_counts: Record<string, number>;
  is_featured: boolean;
  is_series: boolean;
  is_verified: boolean;
  is_anonymous: boolean;
  published_at: string | null;
  created_at: string;
  author_id: string;
  category_id: string | null;
  profiles: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
    is_verified_writer: boolean;
  } | null;
  categories: { slug: string; name: string } | null;
};

// reaction_counts is now a denormalized JSONB column — no separate aggregation query.
const STORY_SELECT = `
  id, slug, title, description, cover_key, status, story_type, language, location,
  reading_minutes, view_count, rating, reaction_counts, is_featured, is_series,
  is_verified, is_anonymous, published_at, created_at, author_id, category_id,
  profiles:author_id ( id, username, display_name, avatar_url, is_verified_writer ),
  categories:category_id ( slug, name )
`;

// Same shape but with inner join for category filtering (single round-trip)
const STORY_SELECT_CAT_INNER = `
  id, slug, title, description, cover_key, status, story_type, language, location,
  reading_minutes, view_count, rating, reaction_counts, is_featured, is_series,
  is_verified, is_anonymous, published_at, created_at, author_id, category_id,
  profiles:author_id ( id, username, display_name, avatar_url, is_verified_writer ),
  categories:category_id!inner ( slug, name )
`;

export type DiscoverFilters = {
  sort?: "trending" | "newest" | "most_read" | "top_rated" | undefined;
  category?: string | undefined;
  type?: "all" | StoryType | undefined; // "all" means every story, not blogs
  length?: "all" | "short" | "long" | undefined;
  language?: "all" | "en" | "hi" | "or" | undefined;
  q?: string | undefined;
};

/* ─── Categories ────────────────────────────────────────────── */

export const categoriesQuery = () =>
  queryOptions({
    queryKey: ["categories"],
    staleTime: 10 * 60_000, // 10 min — categories rarely change
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

/* ─── Stories list (Discover / home rails) ──────────────────── */

export const storiesQuery = (filters: DiscoverFilters = {}, limit = 24, page = 0) =>
  queryOptions({
    queryKey: ["stories", filters, limit, page],
    staleTime: 2 * 60_000, // 2 min — stale reads fine for listings
    queryFn: async () => {
      // When filtering by category slug: use !inner join so PostgREST
      // resolves slug → id in a single query (no extra round-trip).
      const useInner = !!filters.category;
      let q = supabase
        .from("stories")
        .select(useInner ? STORY_SELECT_CAT_INNER : STORY_SELECT)
        .eq("status", "published");

      if (filters.category) {
        // Filter on the embedded resource slug — works with !inner join
        q = (q as ReturnType<typeof q.eq>).eq("categories.slug", filters.category);
      }
      if (filters.type && filters.type !== "all") {
        q = q.eq("story_type", filters.type);
      } else {
        // Blogs have their own page and stay out of the horror listings
        q = q.in("story_type", ["fiction", "true_experience"]);
      }
      if (filters.language && filters.language !== "all") {
        q = q.eq("language", filters.language);
      }
      if (filters.length === "short") q = q.lte("reading_minutes", 10);
      if (filters.length === "long")  q = q.gt("reading_minutes", 10);
      if (filters.q) {
        // Use full-text search via Postgres to_tsvector (hits the GIN index)
        q = q.textSearch("fts", filters.q, { config: "english", type: "websearch" });
      }

      switch (filters.sort) {
        case "newest":
          q = q.order("published_at", { ascending: false });
          break;
        case "top_rated":
          q = q.order("rating", { ascending: false });
          break;
        case "most_read":
        case "trending":
        default:
          q = q.order("view_count", { ascending: false });
      }

      const { data, error } = await q.range(page * limit, page * limit + limit - 1);
      if (error) throw error;
      return (data ?? []) as unknown as StoryRow[];
    },
  });

/* ─── Single story ──────────────────────────────────────────── */

export const storyQuery = (slug: string) =>
  queryOptions({
    queryKey: ["story", slug],
    staleTime: 5 * 60_000, // 5 min
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stories")
        .select(STORY_SELECT)
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as StoryRow | null;
    },
  });

/* ─── Related stories ───────────────────────────────────────── */

export const relatedStoriesQuery = (story?: StoryRow | null) =>
  storiesQuery(
    story?.story_type === "blog"
      ? { type: "blog", sort: "newest" }
      : { category: story?.categories?.slug ?? undefined },
    5,
  );

/* ─── Chapters ──────────────────────────────────────────────── */

export const chaptersQuery = (storyId?: string) =>
  queryOptions({
    queryKey: ["chapters", storyId],
    enabled: !!storyId,
    staleTime: 10 * 60_000, // 10 min — chapter content rarely changes
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chapters")
        .select("id, chapter_number, title, content, reading_minutes")
        .eq("story_id", storyId!)
        .order("chapter_number");
      if (error) throw error;
      return data ?? [];
    },
  });

/* ─── Writers ───────────────────────────────────────────────── */

export const writersQuery = () =>
  queryOptions({
    queryKey: ["writers"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name, bio, avatar_url, is_verified_writer")
        .eq("is_verified_writer", true)
        .limit(12);
      if (error) throw error;
      return data ?? [];
    },
  });

/* ─── Profile ───────────────────────────────────────────────── */

export const profileByUsernameQuery = (username: string) =>
  queryOptions({
    queryKey: ["profile", username],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

/* ─── A writer's published stories ──────────────────────────── */

export const authorStoriesQuery = (profileId?: string) =>
  queryOptions({
    queryKey: ["author-stories", profileId],
    enabled: !!profileId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stories")
        .select(STORY_SELECT)
        .eq("author_id", profileId!)
        .eq("status", "published")
        .order("published_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as StoryRow[];
    },
  });

/* ─── Reactions ─────────────────────────────────────────────── */
// Reads from the denormalized reaction_counts JSONB on the story row.
// Single-column, single-row read — hits the primary key index, no aggregation.

export const reactionsQuery = (storyId?: string) =>
  queryOptions({
    queryKey: ["reactions", storyId],
    enabled: !!storyId,
    staleTime: 30_000, // 30 sec — reactions are live-ish
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stories")
        .select("reaction_counts")
        .eq("id", storyId!)
        .maybeSingle();
      if (error) throw error;
      return (data?.reaction_counts ?? {}) as Record<string, number>;
    },
  });

/* ─── Comments ──────────────────────────────────────────────── */

export const commentsQuery = (storyId?: string, limit = 30, page = 0) =>
  queryOptions({
    queryKey: ["comments", storyId, limit, page],
    enabled: !!storyId,
    staleTime: 60_000, // 1 min
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select(
          "id, body, parent_id, created_at, author_id, profiles:author_id ( username, display_name, avatar_url, is_verified_writer )",
        )
        .eq("story_id", storyId!)
        .eq("is_removed", false)
        .order("created_at", { ascending: false })
        .range(page * limit, page * limit + limit - 1);
      if (error) throw error;
      return data ?? [];
    },
  });

/* ─── Bookmarks ─────────────────────────────────────────────── */

export const bookmarksQuery = (profileId?: string) =>
  queryOptions({
    queryKey: ["bookmarks", profileId],
    enabled: !!profileId,
    staleTime: 2 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookmarks")
        .select(`created_at, stories:story_id ( ${STORY_SELECT} )`)
        .eq("profile_id", profileId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? [])
        .map((r) => r.stories as unknown as StoryRow)
        .filter(Boolean);
    },
  });

/* ─── Reading progress ──────────────────────────────────────── */

export const readingProgressQuery = (profileId?: string) =>
  queryOptions({
    queryKey: ["reading-progress", profileId],
    enabled: !!profileId,
    staleTime: 2 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reading_progress")
        .select(`chapter_number, percent, updated_at, stories:story_id ( ${STORY_SELECT} )`)
        .eq("profile_id", profileId!)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r) => ({
        percent: r.percent,
        chapter_number: r.chapter_number,
        updated_at: r.updated_at,
        story: r.stories as unknown as StoryRow,
      })).filter((r) => r.story);
    },
  });

/* ─── Notifications ─────────────────────────────────────────── */

export const notificationsQuery = (profileId?: string) =>
  queryOptions({
    queryKey: ["notifications", profileId],
    enabled: !!profileId,
    staleTime: 30_000, // 30 sec — inbox should feel fresh
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("profile_id", profileId!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });

/* ─── My stories (dashboard) ────────────────────────────────── */

export const myStoriesQuery = (profileId?: string) =>
  queryOptions({
    queryKey: ["my-stories", profileId],
    enabled: !!profileId,
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stories")
        // author_id is only the public byline; story_owners knows the real author
        .select(`${STORY_SELECT}, story_owners!inner ( profile_id )`)
        .eq("story_owners.profile_id", profileId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as StoryRow[];
    },
  });

/* ─── Series ────────────────────────────────────────────────── */

export const seriesQuery = () =>
  queryOptions({
    queryKey: ["series"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stories")
        .select(STORY_SELECT)
        .eq("status", "published")
        .eq("is_series", true)
        .order("view_count", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as StoryRow[];
    },
  });

/* ─── Is bookmarked ─────────────────────────────────────────── */

export const isBookmarkedQuery = (profileId?: string, storyId?: string) =>
  queryOptions({
    queryKey: ["bookmarked", profileId, storyId],
    enabled: !!profileId && !!storyId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookmarks")
        .select("story_id")
        .eq("profile_id", profileId!)
        .eq("story_id", storyId!)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

/* ─── Follow stats ──────────────────────────────────────────── */

export const followStatsQuery = (profileId?: string) =>
  queryOptions({
    queryKey: ["follow-stats", profileId],
    enabled: !!profileId,
    staleTime: 2 * 60_000,
    queryFn: async () => {
      const [followers, following] = await Promise.all([
        supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", profileId!),
        supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", profileId!),
      ]);
      return { followers: followers.count ?? 0, following: following.count ?? 0 };
    },
  });

/* ─── Recent comments (community page) ─────────────────────── */

export const recentCommentsQuery = (limit = 12) =>
  queryOptions({
    queryKey: ["recent-comments", limit],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select(
          "id, body, created_at, profiles:author_id ( username, display_name, is_verified_writer ), stories:story_id ( slug, title )",
        )
        .eq("is_removed", false)
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data ?? [];
    },
  });

/* ─── Admin stats (single RPC call) ────────────────────────── */

export const adminStatsQuery = () =>
  queryOptions({
    queryKey: ["admin-stats"],
    staleTime: 60_000, // 1 min — stat cards don't need real-time
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_stats");
      if (error) throw error;
      return data as {
        total_stories: number;
        pending_stories: number;
        published_stories: number;
        total_users: number;
        total_comments: number;
        total_views: number;
        total_reactions: number;
      };
    },
  });

/* ─── Mutation helpers ──────────────────────────────────────── */

/**
 * Record a deduplicated story view.
 * Logged-in users: max 1 view per story per hour (enforced server-side).
 * Anon users: 1 view per story per session (guarded here client-side
 * via sessionStorage so we don't hit the DB on every tab focus).
 */
export async function recordView(storyId: string, profileId?: string | null) {
  if (!storyId) return;

  // Client-side session guard for anon users to prevent rapid-fire inserts
  if (!profileId) {
    const key = `sv:${storyId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  }

  await supabase.rpc("record_story_view", {
    p_story_id:   storyId,
    p_profile_id: profileId ?? null,
  });
}

/**
 * Save reading progress via the safe DB upsert function.
 * Uses ON CONFLICT ... DO UPDATE so concurrent calls don't conflict.
 */
export async function saveProgress(storyId: string, chapterNumber: number, percent: number) {
  if (!storyId) return;
  await supabase.rpc("save_reading_progress", {
    p_story_id:       storyId,
    p_chapter_number: chapterNumber,
    p_percent:        Math.min(100, Math.round(percent)),
  });
}

/* ─── Follow system ─────────────────────────────────────────── */

export const followCountsQuery = (profileId: string) =>
  queryOptions({
    queryKey: ["follow-counts", profileId],
    enabled:  !!profileId,
    staleTime: 30_000,
    queryFn: async () => {
      const [{ count: followers }, { count: following }] = await Promise.all([
        supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", profileId),
        supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", profileId),
      ]);
      return { followers: followers ?? 0, following: following ?? 0 };
    },
  });

export const isFollowingQuery = (myProfileId: string | undefined, targetProfileId: string | undefined) =>
  queryOptions({
    queryKey: ["is-following", myProfileId, targetProfileId],
    enabled:  !!myProfileId && !!targetProfileId,
    staleTime: 10_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", myProfileId!)
        .eq("following_id", targetProfileId!)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

export async function followProfile(myProfileId: string, targetProfileId: string) {
  const { error } = await supabase
    .from("follows")
    .insert({ follower_id: myProfileId, following_id: targetProfileId });
  if (error) throw error;
}

export async function unfollowProfile(myProfileId: string, targetProfileId: string) {
  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", myProfileId)
    .eq("following_id", targetProfileId);
  if (error) throw error;
}
