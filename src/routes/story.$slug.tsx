import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Clock,
  Eye,
  Minus,
  Plus,
  Type,
} from "lucide-react";
import { toast } from "sonner";
import {
  chaptersQuery,
  commentsQuery,
  isBookmarkedQuery,
  reactionsQuery,
  storiesQuery,
  storyQuery,
} from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-auth";
import { coverFor } from "@/lib/covers";
import { compactNumber, REACTIONS } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { StoryCard } from "@/components/story-card";
import { SectionHeader } from "@/components/atmosphere";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/story/$slug")({
  component: StoryPage,
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.replace(/-/g, " ")} — Nocturne` },
      { name: "description", content: "A horror story on Nocturne." },
      { property: "og:type", content: "article" },
      { property: "og:url", content: `/story/${params.slug}` },
      { property: "og:title", content: `${params.slug.replace(/-/g, " ")} — Nocturne` },
      { property: "og:description", content: "A horror story on Nocturne." },
    ],
    links: [{ rel: "canonical", href: `/story/${params.slug}` }],
  }),
});

function StoryPage() {
  const { slug } = useParams({ from: "/story/$slug" });
  const qc = useQueryClient();
  const { data: profile } = useProfile();

  const { data: story, isLoading } = useQuery(storyQuery(slug));
  const { data: chapters = [] } = useQuery(chaptersQuery(story?.id));
  const { data: reactionCounts = {} } = useQuery(reactionsQuery(story?.id));
  const { data: comments = [] } = useQuery(commentsQuery(story?.id));
  const { data: saved = false } = useQuery(isBookmarkedQuery(profile?.id, story?.id));
  const { data: related = [] } = useQuery(
    storiesQuery({ category: story?.categories?.slug ?? undefined }, 4),
  );

  const [index, setIndex] = useState(0);
  const [fontSize, setFontSize] = useState(21);
  const [serif, setSerif] = useState(true);
  const [sepia, setSepia] = useState(false);
  const [progress, setProgress] = useState(0);
  const [body, setBody] = useState("");

  const chapter = chapters[index];

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      setProgress((h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Persist reading progress
  useEffect(() => {
    if (!profile?.id || !story?.id || !chapter) return;
    const t = setTimeout(() => {
      void supabase.from("reading_progress").upsert({
        profile_id: profile.id,
        story_id: story.id,
        chapter_number: chapter.chapter_number,
        percent: Math.min(100, Math.round(progress)),
        updated_at: new Date().toISOString(),
      });
    }, 1500);
    return () => clearTimeout(t);
  }, [profile?.id, story?.id, chapter, progress]);

  // Count a read once per mount
  useEffect(() => {
    if (!story?.id) return;
    void supabase.from("story_views").insert({
      story_id: story.id,
      profile_id: profile?.id ?? null,
    });
  }, [story?.id, profile?.id]);

  const paragraphs = useMemo(
    () => (chapter?.content ?? "").split("\n").filter(Boolean),
    [chapter],
  );

  const react = async (key: string) => {
    if (!profile?.id || !story?.id) {
      toast("Sign in to react.");
      return;
    }
    await supabase
      .from("story_reactions")
      .delete()
      .eq("story_id", story.id)
      .eq("profile_id", profile.id);
    await supabase
      .from("story_reactions")
      .insert({ story_id: story.id, profile_id: profile.id, reaction: key as never });
    void qc.invalidateQueries({ queryKey: ["reactions", story.id] });
  };

  const bookmark = async () => {
    if (!profile?.id || !story?.id) {
      toast("Sign in to save stories.");
      return;
    }
    if (saved) {
      await supabase
        .from("bookmarks")
        .delete()
        .eq("profile_id", profile.id)
        .eq("story_id", story.id);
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
    const { error } = await supabase
      .from("comments")
      .insert({ story_id: story.id, author_id: profile.id, body: body.trim() });
    if (error) {
      toast(error.message);
      return;
    }
    setBody("");
    void qc.invalidateQueries({ queryKey: ["comments", story.id] });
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

  return (
    <div className={cn(sepia && "reading-sepia bg-background")}>
      <div
        className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-accent"
        style={{ transform: `scaleX(${progress / 100})` }}
        aria-hidden
      />

      {/* Cover */}
      <header className="grain vignette relative flex min-h-[70vh] items-end overflow-hidden">
        <img
          src={coverFor(story.cover_key)}
          alt={story.title}
          width={1024}
          height={1280}
          className="absolute inset-0 size-full object-cover opacity-55"
        />
        <div className="veil absolute inset-0" />
        <div className="relative mx-auto w-full max-w-[900px] px-4 pt-32 pb-14 sm:px-6">
          <p className="eyebrow">
            {story.categories?.name} · {story.story_type === "true_experience" ? "True Encounter" : "Fiction"}
          </p>
          <h1 className="mt-4 font-display text-[clamp(2.4rem,7vw,4.75rem)] leading-[0.9]">
            {story.title}
          </h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-muted-foreground">
            {story.profiles && (
              <Link
                to="/u/$username"
                params={{ username: story.profiles.username }}
                className="inline-flex items-center gap-1.5 hover:text-foreground"
              >
                by {story.profiles.display_name}
                {story.profiles.is_verified_writer && (
                  <BadgeCheck className="size-3.5 text-gold" />
                )}
              </Link>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3" /> {story.reading_minutes} min read
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Eye className="size-3" /> {compactNumber(story.view_count)}
            </span>
            <Button variant="quiet" size="sm" onClick={bookmark}>
              <Bookmark className={cn("size-3", saved && "fill-current text-accent")} />{" "}
              {saved ? "Saved" : "Save"}
            </Button>
          </div>
        </div>
      </header>

      {/* Reader controls */}
      <div className="sticky top-20 z-40 mx-auto flex max-w-[760px] items-center justify-end gap-2 px-4">
        <div className="glass flex items-center gap-1 rounded-full px-2 py-1">
          <Button variant="ghost" size="icon" aria-label="Smaller text" onClick={() => setFontSize((f) => Math.max(16, f - 1))}>
            <Minus />
          </Button>
          <span className="w-6 text-center text-[11px] text-faint">{fontSize}</span>
          <Button variant="ghost" size="icon" aria-label="Larger text" onClick={() => setFontSize((f) => Math.min(26, f + 1))}>
            <Plus />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Toggle serif" onClick={() => setSerif((s) => !s)}>
            <Type />
          </Button>
          <Button variant="quiet" size="sm" onClick={() => setSepia((s) => !s)}>
            {sepia ? "Dark" : "Sepia"}
          </Button>
        </div>
      </div>

      {/* Body */}
      <article
        className={cn("prose-story mx-auto max-w-[760px] px-4 pt-10 pb-16", !serif && "font-sans")}
        style={{ fontSize: `${fontSize}px`, lineHeight: 1.8 }}
      >
        {chapter && chapters.length > 1 && (
          <p className="eyebrow mb-8 text-[10px]">
            Chapter {chapter.chapter_number} — {chapter.title}
          </p>
        )}
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </article>

      {/* Chapter nav */}
      {chapters.length > 1 && (
        <nav className="mx-auto flex max-w-[760px] items-center justify-between gap-4 border-t border-border px-4 py-8">
          <Button
            variant="outline"
            disabled={index === 0}
            onClick={() => {
              setIndex((i) => i - 1);
              window.scrollTo({ top: 0 });
            }}
          >
            <ArrowLeft /> Previous
          </Button>
          <span className="text-[11px] tracking-[0.2em] text-faint uppercase">
            {index + 1} / {chapters.length}
          </span>
          <Button
            variant="hero"
            size="lg"
            disabled={index === chapters.length - 1}
            onClick={() => {
              setIndex((i) => i + 1);
              window.scrollTo({ top: 0 });
            }}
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
        <p className="eyebrow mb-5">Discussion · {comments.length}</p>
        <div className="rounded-lg border border-border bg-card p-4">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder={profile ? "Say something to the dark…" : "Sign in to comment."}
            disabled={!profile}
            className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-faint"
          />
          <div className="mt-2 flex justify-end">
            <Button variant="hero" size="sm" disabled={!profile || !body.trim()} onClick={postComment}>
              Post
            </Button>
          </div>
        </div>
        <ul className="mt-6 space-y-5">
          {comments.map((c) => {
            const p = c.profiles as unknown as { display_name: string; username: string } | null;
            return (
              <li key={c.id} className="border-b border-border pb-5">
                <p className="text-xs text-muted-foreground">{p?.display_name ?? "Reader"}</p>
                <p className="mt-1.5 text-sm leading-relaxed">{c.body}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Related */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <SectionHeader eyebrow="If that disturbed you…" title="These are worse." />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {related
            .filter((r) => r.id !== story.id)
            .slice(0, 4)
            .map((r) => (
              <StoryCard key={r.id} story={r} />
            ))}
        </div>
      </section>
    </div>
  );
}
