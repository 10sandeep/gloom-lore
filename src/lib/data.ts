import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type StoryRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  cover_key: string | null;
  status: string;
  story_type: string;
  location: string | null;
  reading_minutes: number;
  view_count: number;
  rating: number;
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

const STORY_SELECT = `
  id, slug, title, description, cover_key, status, story_type, location,
  reading_minutes, view_count, rating, is_featured, is_series, is_verified, is_anonymous,
  published_at, created_at, author_id, category_id,
  profiles:author_id ( id, username, display_name, avatar_url, is_verified_writer ),
  categories:category_id ( slug, name )
`;

export type DiscoverFilters = {
  sort?: "trending" | "newest" | "most_read" | "top_rated" | undefined;
  category?: string | undefined;
  type?: "all" | "true_experience" | "fiction" | undefined;
  length?: "all" | "short" | "long" | undefined;
  q?: string | undefined;
};

export const categoriesQuery = () =>
  queryOptions({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60_000,
  });

export const storiesQuery = (filters: DiscoverFilters = {}, limit = 24) =>
  queryOptions({
    queryKey: ["stories", filters, limit],
    queryFn: async () => {
      let q = supabase.from("stories").select(STORY_SELECT).eq("status", "published");

      if (filters.category) {
        const { data: cat } = await supabase
          .from("categories")
          .select("id")
          .eq("slug", filters.category)
          .maybeSingle();
        if (cat) q = q.eq("category_id", cat.id);
      }
      if (filters.type && filters.type !== "all") q = q.eq("story_type", filters.type);
      if (filters.length === "short") q = q.lte("reading_minutes", 10);
      if (filters.length === "long") q = q.gt("reading_minutes", 10);
      if (filters.q) q = q.or(`title.ilike.%${filters.q}%,description.ilike.%${filters.q}%,location.ilike.%${filters.q}%`);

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

      const { data, error } = await q.limit(limit);
      if (error) throw error;
      return (data ?? []) as unknown as StoryRow[];
    },
  });

export const storyQuery = (slug: string) =>
  queryOptions({
    queryKey: ["story", slug],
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

export const chaptersQuery = (storyId?: string) =>
  queryOptions({
    queryKey: ["chapters", storyId],
    enabled: !!storyId,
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

export const writersQuery = () =>
  queryOptions({
    queryKey: ["writers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name, bio, avatar_url, is_verified_writer")
        .limit(12);
      if (error) throw error;
      return data ?? [];
    },
  });

export const profileByUsernameQuery = (username: string) =>
  queryOptions({
    queryKey: ["profile", username],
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

export const reactionsQuery = (storyId?: string) =>
  queryOptions({
    queryKey: ["reactions", storyId],
    enabled: !!storyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("story_reactions")
        .select("reaction")
        .eq("story_id", storyId!);
      if (error) throw error;
      const counts: Record<string, number> = {};
      for (const r of data ?? []) counts[r.reaction] = (counts[r.reaction] ?? 0) + 1;
      return counts;
    },
  });

export const commentsQuery = (storyId?: string) =>
  queryOptions({
    queryKey: ["comments", storyId],
    enabled: !!storyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select(
          "id, body, parent_id, created_at, author_id, profiles:author_id ( username, display_name, avatar_url, is_verified_writer )",
        )
        .eq("story_id", storyId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

export const bookmarksQuery = (profileId?: string) =>
  queryOptions({
    queryKey: ["bookmarks", profileId],
    enabled: !!profileId,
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

export const readingProgressQuery = (profileId?: string) =>
  queryOptions({
    queryKey: ["reading-progress", profileId],
    enabled: !!profileId,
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

export const notificationsQuery = (profileId?: string) =>
  queryOptions({
    queryKey: ["notifications", profileId],
    enabled: !!profileId,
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

export const myStoriesQuery = (profileId?: string) =>
  queryOptions({
    queryKey: ["my-stories", profileId],
    enabled: !!profileId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stories")
        .select(STORY_SELECT)
        .eq("author_id", profileId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as StoryRow[];
    },
  });

export const seriesQuery = () =>
  queryOptions({
    queryKey: ["series"],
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

export const isBookmarkedQuery = (profileId?: string, storyId?: string) =>
  queryOptions({
    queryKey: ["bookmarked", profileId, storyId],
    enabled: !!profileId && !!storyId,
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

export const followStatsQuery = (profileId?: string) =>
  queryOptions({
    queryKey: ["follow-stats", profileId],
    enabled: !!profileId,
    queryFn: async () => {
      const [followers, following] = await Promise.all([
        supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", profileId!),
        supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", profileId!),
      ]);
      return { followers: followers.count ?? 0, following: following.count ?? 0 };
    },
  });

export const recentCommentsQuery = (limit = 12) =>
  queryOptions({
    queryKey: ["recent-comments", limit],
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
