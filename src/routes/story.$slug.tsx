import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  BadgeCheck,
  Clock,
  Download,
  Eye,
  Heart,
  ListPlus,
  Lock,
  MessageCircle,
  Minus,
  Moon,
  Plus,
  Reply,
  Send,
  Star,
  Sun,
  SunMedium,
  ThumbsUp,
  Trash2,
  Type,
} from "lucide-react";
import { toast } from "sonner";
import {
  chaptersQuery,
  commentsQuery,
  followCountsQuery,
  isBookmarkedQuery,
  reactionsQuery,
  recordView,
  saveProgress,
  relatedStoriesQuery,
  storyQuery,
} from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-auth";
import { coverFor } from "@/lib/covers";
import { compactNumber, REACTIONS } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { ANONYMOUS_PROFILE_ID, FollowButton } from "@/components/follow-button";
import { StoryCard } from "@/components/story-card";
import { SectionHeader } from "@/components/atmosphere";
import { cn } from "@/lib/utils";
import { absoluteUrl, excerpt, jsonLd, NOINDEX, pageSeo, SITE_URL } from "@/lib/seo";
import { isServer, loadSafely, setStatus } from "@/lib/ssr";

function timeAgo(dateStr: string) {
  const m = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const AVATAR_COLORS = [
  "bg-[oklch(0.35_0.12_25)] text-[oklch(0.88_0.04_25)]",   // crimson
  "bg-[oklch(0.32_0.08_50)] text-[oklch(0.88_0.05_50)]",   // amber
  "bg-[oklch(0.28_0.06_265)] text-[oklch(0.85_0.04_265)]", // indigo
  "bg-[oklch(0.30_0.07_160)] text-[oklch(0.88_0.05_160)]", // teal
];

function avatarColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

type CommentRow = {
  id: string;
  body: string;
  author_id?: string | null;
  created_at?: unknown;
  profiles?: unknown;
};

function CommentsSection({
  comments,
  profile,
  body,
  setBody,
  textareaRef,
  onPost,
  onDelete,
  onReply,
  likedComments,
  onToggleLike,
  placeholder,
  cardClass,
}: {
  comments: CommentRow[];
  profile: { id: string; display_name?: string } | null | undefined;
  body: string;
  setBody: (v: string) => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  onPost: () => void;
  onDelete: (id: string) => void;
  onReply: (name: string) => void;
  likedComments: Set<string>;
  onToggleLike: (id: string) => void;
  placeholder: string;
  cardClass?: string;
}) {
  const [sort, setSort] = useState<"newest" | "oldest">("newest");

  const sorted = [...comments].sort((a, b) => {
    const ta = "created_at" in a && a.created_at ? new Date(String(a.created_at)).getTime() : 0;
    const tb = "created_at" in b && b.created_at ? new Date(String(b.created_at)).getTime() : 0;
    return sort === "newest" ? tb - ta : ta - tb;
  });

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); onPost(); }
  };

  return (
    <div className={cardClass}>
      {/* Header */}
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-foreground">Discussion</h3>
          {comments.length > 0 && (
            <span className="rounded-full bg-elevated px-2 py-0.5 text-[11px] font-medium text-faint">
              {comments.length}
            </span>
          )}
        </div>
        {comments.length > 1 && (
          <button
            onClick={() => setSort((s) => s === "newest" ? "oldest" : "newest")}
            className="flex items-center gap-1 text-[11px] text-faint transition-colors hover:text-foreground"
          >
            <ArrowUpDown className="size-3" />
            {sort === "newest" ? "Newest first" : "Oldest first"}
          </button>
        )}
      </div>

      {/* Input */}
      {profile ? (
        <div className="rounded-xl border border-border bg-background p-4 focus-within:border-accent/50 transition-colors duration-200">
          <textarea
            ref={textareaRef}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={handleKey}
            maxLength={1000}
            rows={3}
            placeholder={placeholder}
            className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-faint"
          />
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <span className={cn("text-[11px]", body.length > 900 ? "text-accent" : "text-faint")}>
              {body.length}/1000
              <span className="ml-2 opacity-60">Ctrl+Enter to post</span>
            </span>
            <Button variant="hero" size="sm" disabled={!body.trim()} onClick={onPost}>
              <Send className="size-3.5" /> Post
            </Button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-background p-5 text-center">
          <p className="text-sm text-muted-foreground">
            <Link to="/auth" search={{ mode: "signin" }} className="font-medium text-accent hover:underline">
              Sign in
            </Link>
            {" "}to join the discussion.
          </p>
        </div>
      )}

      {/* Empty state */}
      {sorted.length === 0 && (
        <div className="mt-8 flex flex-col items-center gap-2 py-4 text-center">
          <MessageCircle className="size-8 text-faint opacity-30" />
          <p className="text-sm text-faint">No comments yet. Start the conversation.</p>
        </div>
      )}

      {/* Comment list */}
      {sorted.length > 0 && (
        <ul className="mt-5 divide-y divide-border">
          {sorted.map((c) => {
            const p = c.profiles as { display_name: string; username: string } | null;
            const name = p?.display_name ?? "Reader";
            const isOwn = !!profile?.id && c.author_id === profile.id;
            const liked = likedComments.has(c.id);
            return (
              <li key={c.id} className="group py-4 first:pt-2">
                <div className="flex gap-3">
                  <div className={`grid size-9 shrink-0 place-items-center rounded-full text-[11px] font-bold ${avatarColor(name)}`}>
                    {name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <p className="text-xs font-semibold text-foreground">{name}</p>
                        {"created_at" in c && c.created_at != null && (
                          <p className="text-[10px] text-faint">{timeAgo(String(c.created_at))}</p>
                        )}
                      </div>
                      {/* Actions — visible on hover */}
                      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                        <button
                          onClick={() => onReply(name)}
                          className="flex items-center gap-1 rounded-full px-2 py-1 text-[10px] text-faint transition-colors hover:text-foreground"
                        >
                          <Reply className="size-3" /> Reply
                        </button>
                        <button
                          onClick={() => onToggleLike(c.id)}
                          className={cn(
                            "flex items-center gap-1 rounded-full px-2 py-1 text-[10px] transition-colors",
                            liked ? "text-accent" : "text-faint hover:text-foreground",
                          )}
                        >
                          <ThumbsUp className={cn("size-3", liked && "fill-current")} />
                          {liked ? "Liked" : "Like"}
                        </button>
                        {isOwn && (
                          <button
                            onClick={() => onDelete(c.id)}
                            className="rounded-full p-1.5 text-faint transition-colors hover:text-destructive"
                            aria-label="Delete comment"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{c.body}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export const Route = createFileRoute("/story/$slug")({
  component: StoryPage,
  loader: async ({ context: { queryClient }, params }) => {
    const story = await loadSafely(() => queryClient.ensureQueryData(storyQuery(params.slug)));
    if (!story) {
      if (isServer && story === null) {
        setStatus(404);
        // It may be the reader's own draft, so let the browser look again while signed in
        queryClient.removeQueries({ queryKey: storyQuery(params.slug).queryKey });
      }
      return null;
    }
    // In the browser the page shows these as they arrive
    if (!isServer) return { story, opening: "" };
    const loaded = await loadSafely(() =>
      Promise.all([
        queryClient.ensureQueryData(chaptersQuery(story.id)),
        queryClient.ensureQueryData(relatedStoriesQuery(story)),
        story.profiles && queryClient.ensureQueryData(followCountsQuery(story.profiles.id)),
      ]),
    );
    return { story, opening: excerpt(loaded?.[0][0]?.content ?? "") };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return { meta: [{ title: "Story — Galpalipi" }, NOINDEX] };
    const { story, opening } = loaderData;
    const path = `/story/${params.slug}`;
    const author = story.profiles?.display_name ?? "Anonymous";
    const kind = { blog: "Blog", true_experience: "True Horror Story" }[story.story_type] ?? "Horror Story";
    const description = excerpt(story.description || opening || `Read ${story.title} by ${author} on Galpalipi.`);
    const image = coverFor(story.cover_key);
    const seo = pageSeo({
      title: `${story.title} — ${kind} by ${author} | Galpalipi`,
      description,
      path,
      image,
      type: "article",
      noindex: story.status !== "published",
    });
    const section = story.story_type === "blog" ? ["Blogs", "/blogs"] : ["Stories", "/discover"];
    return {
      ...seo,
      scripts: [
        jsonLd([
          {
            "@context": "https://schema.org",
            "@type": story.story_type === "blog" ? "BlogPosting" : "Article",
            headline: story.title,
            description,
            image: absoluteUrl(image),
            url: absoluteUrl(path),
            mainEntityOfPage: absoluteUrl(path),
            inLanguage: story.language,
            datePublished: story.published_at ?? undefined,
            genre: story.categories?.name,
            author: {
              "@type": "Person",
              name: author,
              url: story.profiles ? absoluteUrl(`/u/${story.profiles.username}`) : undefined,
            },
            publisher: { "@type": "Organization", name: "Galpalipi", url: SITE_URL },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [["Home", "/"], section, [story.title, path]].map(([name, to], i) => ({
              "@type": "ListItem",
              position: i + 1,
              name,
              item: absoluteUrl(to!),
            })),
          },
        ]),
      ],
    };
  },
});

type Mode = "overview" | "reading";

function StoryPage() {
  const { slug } = useParams({ from: "/story/$slug" });
  const qc = useQueryClient();
  const { data: profile } = useProfile();

  const { data: story, isLoading } = useQuery(storyQuery(slug));
  const { data: chapters = [] } = useQuery(chaptersQuery(story?.id));
  const isAnonymous = story?.profiles?.id === ANONYMOUS_PROFILE_ID;
  const { data: followCounts } = useQuery(
    followCountsQuery(isAnonymous ? "" : (story?.profiles?.id ?? "")),
  );
  const { data: reactionCounts = {} } = useQuery(reactionsQuery(story?.id));
  const { data: comments = [] } = useQuery(commentsQuery(story?.id));
  const { data: saved = false } = useQuery(isBookmarkedQuery(profile?.id, story?.id));
  const isBlog = story?.story_type === "blog";
  const { data: related = [] } = useQuery(relatedStoriesQuery(story));

  type Theme = "default" | "sepia" | "dark";

  const [mode, setMode] = useState<Mode>("overview");
  const [index, setIndex] = useState(0);
  const [fontSize, setFontSize] = useState(21);
  const [serif, setSerif] = useState(true);
  const [theme, setTheme] = useState<Theme>("default");
  const [progress, setProgress] = useState(0);
  const [body, setBody] = useState("");
  const [liked, setLiked] = useState(false);
  const [likedComments, setLikedComments] = useState<Set<string>>(new Set());
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const chapter = chapters[index];
  const totalMinutes = chapter?.reading_minutes ?? story?.reading_minutes ?? 1;
  const minutesLeft = Math.max(1, Math.ceil(totalMinutes * (1 - progress / 100)));
  const cycleTheme = () => setTheme((t) => t === "default" ? "sepia" : t === "sepia" ? "dark" : "default");

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      setProgress((h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Debounced reading progress save — uses ON CONFLICT safe upsert function
  useEffect(() => {
    if (!story?.id || !chapter) return;
    const t = setTimeout(() => {
      void saveProgress(story.id, chapter.chapter_number, progress);
    }, 1500);
    return () => clearTimeout(t);
  }, [story?.id, chapter, progress]);

  // Deduplicated view recording — 1 view / user / hour server-side
  useEffect(() => {
    if (!story?.id) return;
    void recordView(story.id, profile?.id ?? null);
  }, [story?.id, profile?.id]);

  const paragraphs = useMemo(
    () => (chapter?.content ?? "").split("\n").filter(Boolean),
    [chapter],
  );

  const readChapter = (i: number) => {
    setIndex(i);
    setMode("reading");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const react = async (key: string) => {
    if (!profile?.id || !story?.id) { toast("Sign in to react."); return; }
    await supabase.from("story_reactions").delete().eq("story_id", story.id).eq("profile_id", profile.id);
    await supabase.from("story_reactions").insert({ story_id: story.id, profile_id: profile.id, reaction: key as never });
    void qc.invalidateQueries({ queryKey: ["reactions", story.id] });
  };

  const toggleLike = async () => {
    if (!profile?.id || !story?.id) { toast("Sign in to like this story."); return; }
    if (liked) {
      await supabase.from("story_reactions").delete()
        .eq("story_id", story.id).eq("profile_id", profile.id).eq("reaction", "loved" as never);
      setLiked(false);
    } else {
      await supabase.from("story_reactions").delete().eq("story_id", story.id).eq("profile_id", profile.id);
      await supabase.from("story_reactions").insert({ story_id: story.id, profile_id: profile.id, reaction: "loved" as never });
      setLiked(true);
    }
    void qc.invalidateQueries({ queryKey: ["reactions", story.id] });
  };

  const bookmark = async () => {
    if (!profile?.id || !story?.id) { toast("Sign in to save stories."); return; }
    if (saved) {
      await supabase.from("bookmarks").delete().eq("profile_id", profile.id).eq("story_id", story.id);
      toast("Removed from your library.");
    } else {
      await supabase.from("bookmarks").insert({ profile_id: profile.id, story_id: story.id });
      toast("Saved to your library.");
    }
    void qc.invalidateQueries({ queryKey: ["bookmarked", profile.id, story.id] });
    void qc.invalidateQueries({ queryKey: ["bookmarks", profile.id] });
  };

  const postComment = async () => {
    if (!profile?.id || !story?.id || !body.trim()) return;
    const { error } = await supabase.from("comments").insert({ story_id: story.id, author_id: profile.id, body: body.trim() });
    if (error) { toast(error.message); return; }
    setBody("");
    void qc.invalidateQueries({ queryKey: ["comments", story.id] });
  };

  const deleteComment = async (id: string) => {
    if (!profile?.id || !story?.id) return;
    await supabase.from("comments").delete().eq("id", id).eq("author_id", profile.id);
    void qc.invalidateQueries({ queryKey: ["comments", story.id] });
  };

  const handleReply = (name: string) => {
    setBody(`@${name} `);
    setTimeout(() => {
      textareaRef.current?.focus();
      textareaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  };

  const toggleCommentLike = (id: string) => {
    setLikedComments((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  if (isLoading) {
    return <div className="mx-auto max-w-[760px] px-4 pt-40 pb-24 text-faint">Loading…</div>;
  }
  if (!story) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-40 pb-24 text-center">
        <h1 className="font-display text-4xl">This story is gone.</h1>
        <Button variant="veil" className="mt-6" asChild>
          <Link to="/discover">Find another</Link>
        </Button>
      </div>
    );
  }

  /* ─── OVERVIEW MODE ────────────────────────────────────────────────── */
  if (mode === "overview") {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-5xl space-y-4 px-4 pt-28 pb-24 sm:px-6">

          {/* ── Hero card ── */}
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:gap-8">

              {/* Cover */}
              <div className="shrink-0 self-start">
                <img
                  src={coverFor(story.cover_key)}
                  alt={story.title}
                  width={176}
                  height={234}
                  className="w-full rounded-xl object-cover shadow-md sm:h-[234px] sm:w-44"
                  style={{ aspectRatio: "3/4" }}
                />
              </div>

              {/* Info column */}
              <div className="flex min-w-0 flex-1 flex-col">
                <h1 className="font-display text-2xl font-bold leading-tight text-foreground sm:text-3xl">
                  {story.title}
                </h1>

                {/* Genre tags */}
                <div className="mt-3 flex flex-wrap gap-2">
                  {story.categories?.name && (
                    <span className="rounded-full border border-border bg-background px-3 py-1 text-[11px] tracking-wide text-muted-foreground">
                      {story.categories.name}
                    </span>
                  )}
                  <span className="rounded-full border border-border bg-background px-3 py-1 text-[11px] tracking-wide text-muted-foreground">
                    {isBlog ? "Blog" : story.story_type === "true_experience" ? "True Encounter" : "Fiction"}
                  </span>
                  {story.is_series && (
                    <span className="rounded-full border border-border bg-background px-3 py-1 text-[11px] tracking-wide text-muted-foreground">
                      Series
                    </span>
                  )}
                </div>

                {/* Synopsis */}
                <p className="mt-4 line-clamp-5 text-sm leading-relaxed text-muted-foreground">
                  {story.description}
                </p>

                {/* Stats */}
                <div className="mt-5 flex gap-8 border-t border-border pt-5">
                  <div>
                    <p className="font-display text-lg font-semibold">{story.reading_minutes} min</p>
                    <p className="text-[11px] text-muted-foreground">Reading time</p>
                  </div>
                  <div>
                    <p className="font-display text-lg font-semibold">{compactNumber(story.view_count)}+</p>
                    <p className="text-[11px] text-muted-foreground">Readers</p>
                  </div>
                  {!isBlog && chapters.length > 0 && (
                    <div>
                      <p className="font-display text-lg font-semibold">{chapters.length}</p>
                      <p className="text-[11px] text-muted-foreground">Chapters</p>
                    </div>
                  )}
                </div>

                {/* CTAs */}
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Button
                    variant="hero"
                    size="lg"
                    className="flex-1 sm:min-w-[160px] sm:flex-none"
                    onClick={() => readChapter(0)}
                  >
                    Read Now
                  </Button>

                  {/* Like button */}
                  <button
                    onClick={toggleLike}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-all duration-300",
                      liked
                        ? "border-red-400 bg-red-50 text-red-500"
                        : "border-border bg-card text-muted-foreground hover:border-red-300 hover:text-red-400",
                    )}
                    aria-label={liked ? "Unlike" : "Like this story"}
                  >
                    <Heart className={cn("size-4 transition-all", liked && "fill-current")} />
                    <span>{(reactionCounts["loved"] ?? 0) + (liked ? 1 : 0)}</span>
                  </button>

                  <div className="flex items-center gap-2 border-l border-border pl-3">
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={saved ? "Remove from library" : "Save to library"}
                      onClick={bookmark}
                      title={saved ? "Remove from library" : "Save to library"}
                    >
                      <ListPlus className={cn("size-4", saved && "text-accent")} />
                    </Button>
                    <Button variant="outline" size="icon" aria-label="Download">
                      <Download className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── Author card ── */}
          {story.profiles && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-4">
                <Link
                  to="/u/$username"
                  params={{ username: story.profiles.username }}
                  className="flex items-center gap-3"
                >
                  <div className="grid size-12 shrink-0 place-items-center rounded-full border border-border bg-elevated font-display text-sm font-semibold">
                    {story.profiles.display_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="flex items-center gap-1.5 font-medium text-foreground">
                      {story.profiles.display_name}
                      {story.profiles.is_verified_writer && (
                        <BadgeCheck className="size-4 text-gold" />
                      )}
                    </p>
                    {followCounts && (
                      <p className="text-xs text-muted-foreground">
                        {compactNumber(followCounts.followers)}{" "}
                        {followCounts.followers === 1 ? "follower" : "followers"}
                      </p>
                    )}
                  </div>
                </Link>
                <FollowButton
                  profileId={story.profiles.id}
                  username={story.profiles.username}
                  size="sm"
                />
              </div>
            </div>
          )}

          {/* ── Opening ── the story text itself, so readers and search engines see it */}
          {paragraphs.length > 0 && index === 0 && (
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-8">
              <h2 className="text-lg font-semibold text-foreground">Start reading</h2>
              <div className="relative mt-4 max-h-80 overflow-hidden">
                <div lang={story.language} className="prose-story text-base leading-relaxed">
                  {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-card to-transparent" />
              </div>
              <Button variant="outline" className="mt-4" onClick={() => readChapter(0)}>
                Continue reading <ArrowRight />
              </Button>
            </div>
          )}

          {/* ── Chapters grid ── */}
          {!isBlog && chapters.length > 0 && (
            <div className="space-y-3">
              <h2 className="px-1 text-lg font-semibold text-foreground">Chapters</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {chapters.map((ch, i) => {
                  const locked = !ch.content || ch.content.trim().length < 20;
                  const chViews = Math.max(10, Math.round(story.view_count / (i + 1.3)));
                  return (
                    <button
                      key={ch.id}
                      onClick={() => !locked && readChapter(i)}
                      className={cn(
                        "rounded-xl border border-border bg-card p-4 text-left transition-all duration-200",
                        locked
                          ? "cursor-default opacity-80"
                          : "cursor-pointer hover:border-accent/40 hover:shadow-sm",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold leading-snug text-foreground">
                            {ch.chapter_number}.&nbsp;
                            {ch.title || `Chapter ${ch.chapter_number}`}
                          </p>
                          {locked ? (
                            <p className="mt-1.5 text-[11px] text-muted-foreground">
                              Download the app to read this chapter
                            </p>
                          ) : (
                            <div className="mt-1.5 flex items-center gap-3 text-[11px] text-faint">
                              <span className="inline-flex items-center gap-1">
                                <Eye className="size-3" /> {compactNumber(chViews)}
                              </span>
                              <span className="inline-flex items-center gap-1 text-gold">
                                <Star className="size-3 fill-current" /> {story.rating}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="size-3" /> {ch.reading_minutes ?? 1} min
                              </span>
                            </div>
                          )}
                        </div>
                        {locked && <Lock className="mt-0.5 size-4 shrink-0 text-gold" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Reactions ── */}
          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="mb-4 font-semibold text-foreground">How did it make you feel?</h3>
            <div className="flex flex-wrap gap-2">
              {REACTIONS.map((r) => (
                <button
                  key={r.key}
                  onClick={() => react(r.key)}
                  className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-sm"
                >
                  <span className="text-base">{r.emoji}</span>
                  <span className="text-muted-foreground">{r.label}</span>
                  {(reactionCounts[r.key] ?? 0) > 0 && (
                    <span className="rounded-full bg-elevated px-1.5 py-0.5 text-[10px] font-semibold text-faint">
                      {reactionCounts[r.key]}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* ── Comments ── */}
          <CommentsSection
            comments={comments as CommentRow[]}
            profile={profile}
            body={body}
            setBody={setBody}
            textareaRef={textareaRef}
            onPost={postComment}
            onDelete={deleteComment}
            onReply={handleReply}
            likedComments={likedComments}
            onToggleLike={toggleCommentLike}
            placeholder="Write a comment…"
            cardClass="rounded-2xl border border-border bg-card p-5"
          />

          {/* ── Related stories ── */}
          {related.filter((r) => r.id !== story.id).length > 0 && (
            <div className="space-y-4 pt-4">
              <SectionHeader
                eyebrow={isBlog ? "More blogs" : "More like this"}
                title={isBlog ? "Read another experience." : "You might also fear."}
              />
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {related
                  .filter((r) => r.id !== story.id)
                  .slice(0, 4)
                  .map((r) => (
                    <StoryCard key={r.id} story={r} />
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ─── READING MODE ─────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-background">
      {/* Reading progress bar */}
      <div
        className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-accent transition-transform duration-150"
        style={{ transform: `scaleX(${progress / 100})` }}
        aria-hidden
      />

      {/* Sticky toolbar */}
      <div className="sticky top-16 z-40 flex items-center justify-between px-4 py-2">
        <button
          onClick={() => { setMode("overview"); window.scrollTo({ top: 0 }); }}
          className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> {isBlog ? "Back" : "All chapters"}
        </button>
        <div className="glass flex items-center gap-1 rounded-full px-2 py-1">
          <Button variant="ghost" size="icon" aria-label="Smaller" onClick={() => setFontSize((f) => Math.max(16, f - 1))}>
            <Minus />
          </Button>
          <span className="w-6 text-center text-[11px] text-faint">{fontSize}</span>
          <Button variant="ghost" size="icon" aria-label="Larger" onClick={() => setFontSize((f) => Math.min(26, f + 1))}>
            <Plus />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Toggle serif" onClick={() => setSerif((s) => !s)}>
            <Type />
          </Button>

          {/* 3-way theme toggle: Default → Sepia → Dark */}
          <button
            onClick={cycleTheme}
            aria-label="Cycle reading theme"
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            {theme === "default" && <><Sun className="size-3.5" /> Default</>}
            {theme === "sepia"   && <><SunMedium className="size-3.5" /> Sepia</>}
            {theme === "dark"    && <><Moon className="size-3.5" /> Dark</>}
          </button>

          {/* Time remaining */}
          <span className="hidden items-center gap-1 rounded-full px-3 py-1.5 text-[11px] text-faint sm:flex">
            <Clock className="size-3" />
            {minutesLeft} min left
          </span>
        </div>
      </div>

      {/* ── Reading zone: only this area gets the dark/sepia treatment ── */}
      <div className={cn(
        "transition-colors duration-300",
        theme === "sepia" && "reading-sepia bg-background",
        theme === "dark"  && "reading-dark bg-background",
      )}>

      {/* Chapter heading */}
      <div
        className="mx-auto max-w-[760px] px-4 pt-6 pb-2"
        style={{
          color: theme === "dark" ? "oklch(0.85 0.006 85)" : theme === "sepia" ? "oklch(0.22 0.018 60)" : undefined,
        }}
      >
        <p className="eyebrow text-[10px]">{isBlog ? "Blog" : story.title}</p>
        <h2 className="mt-2 font-display text-2xl font-bold leading-tight">
          {isBlog ? story.title : chapter?.title || `Chapter ${chapter?.chapter_number ?? 1}`}
        </h2>
        {chapter && (
          <div className="mt-2 flex items-center gap-4 text-[11px] text-faint">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" /> {chapter.reading_minutes ?? story.reading_minutes} min
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="size-3" /> {compactNumber(Math.round(story.view_count / (index + 1.3)))}
            </span>
          </div>
        )}
        <hr className="blood-rule mt-4 border-0" aria-hidden />
      </div>

      {/* Story body */}
      <article
        lang={story.language}
        className={cn("prose-story mx-auto max-w-[760px] px-4 pt-6 pb-16", !serif && "font-sans")}
        style={{
          fontSize: `${fontSize}px`,
          lineHeight: 1.8,
          color: theme === "dark"
            ? "oklch(0.85 0.006 85)"   /* off-white for dark bg */
            : theme === "sepia"
            ? "oklch(0.22 0.018 60)"   /* dark warm ink for cream bg */
            : undefined,               /* default: inherits site foreground */
        }}
      >
        {paragraphs.length > 0
          ? paragraphs.map((p, i) => <p key={i}>{p}</p>)
          : <p className="italic text-muted-foreground">{isBlog ? "This blog" : "This chapter"} has no content yet.</p>
        }
      </article>
      </div>{/* end reading zone */}

      {/* Chapter navigation */}
      {chapters.length > 1 && (
        <nav className="mx-auto flex max-w-[760px] items-center justify-between gap-4 border-t border-border px-4 py-8">
          <Button
            variant="outline"
            disabled={index === 0}
            onClick={() => { setIndex((i) => i - 1); window.scrollTo({ top: 0 }); }}
          >
            <ArrowLeft /> Previous
          </Button>
          <button
            onClick={() => { setMode("overview"); window.scrollTo({ top: 0 }); }}
            className="text-[11px] tracking-[0.18em] text-faint uppercase transition-colors hover:text-foreground"
          >
            {index + 1} / {chapters.length}
          </button>
          <Button
            variant="hero"
            size="lg"
            disabled={index === chapters.length - 1}
            onClick={() => { setIndex((i) => i + 1); window.scrollTo({ top: 0 }); }}
          >
            Next chapter <ArrowRight />
          </Button>
        </nav>
      )}

      {/* Reactions */}
      <section className="mx-auto max-w-[760px] px-4 py-10">
        <p className="eyebrow mb-4">How did that leave you?</p>
        <div className="flex flex-wrap gap-2">
          {REACTIONS.map((r) => (
            <button
              key={r.key}
              onClick={() => react(r.key)}
              className="cursor-pointer rounded-full border border-border bg-card px-4 py-2 text-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/50"
            >
              <span className="mr-2">{r.emoji}</span>
              {r.label}
              <span className="ml-2 text-faint">{reactionCounts[r.key] ?? 0}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Comments */}
      <section className="mx-auto max-w-[760px] px-4 py-10">
        <CommentsSection
          comments={comments as CommentRow[]}
          profile={profile}
          body={body}
          setBody={setBody}
          textareaRef={textareaRef}
          onPost={postComment}
          onDelete={deleteComment}
          onReply={handleReply}
          likedComments={likedComments}
          onToggleLike={toggleCommentLike}
          placeholder={isBlog ? "Write a comment…" : "Say something to the dark…"}
        />
      </section>

      {/* Back to overview at bottom */}
      <div className="mx-auto max-w-[760px] px-4 pb-16 text-center">
        <Button
          variant="outline"
          onClick={() => { setMode("overview"); window.scrollTo({ top: 0 }); }}
        >
          <ArrowLeft /> {isBlog ? "Back to blog overview" : "Back to story overview"}
        </Button>
      </div>
    </div>
  );
}
