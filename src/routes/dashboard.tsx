import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Eye, FileText, Loader2, MessageSquare, PenLine, Star, Users } from "lucide-react";
import { followStatsQuery, myStoriesQuery } from "@/lib/data";
import { useProfile } from "@/hooks/use-auth";
import { compactNumber, timeAgo } from "@/lib/format";
import { coverFor } from "@/lib/covers";
import { Atmosphere, SectionHeader } from "@/components/atmosphere";
import { Button } from "@/components/ui/button";
import { NOINDEX } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
  head: () => ({
    meta: [ NOINDEX,
      { title: "Writer Dashboard — Galpalipi" },
      {
        name: "description",
        content: "Track reads, ratings and followers across every horror story you've published.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Writer Dashboard — Galpalipi" },
      { property: "og:description", content: "Your stories, reads and followers on Galpalipi." },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const STATUS_TONE: Record<string, string> = {
  published: "text-gold",
  pending: "text-accent",
  draft: "text-faint",
  under_review: "text-accent",
  rejected: "text-destructive",
  archived: "text-faint",
};

function DashboardPage() {
  const { data: profile, isLoading } = useProfile();
  const stories = useQuery(myStoriesQuery(profile?.id));
  const follows = useQuery(followStatsQuery(profile?.id));

  const list = stories.data ?? [];
  const drafts = list.filter((s) => s.status === "draft" || s.status === "pending");
  const published = list.filter((s) => s.status === "published");
  const reads = list.reduce((n, s) => n + s.view_count, 0);
  const avgRating = published.length
    ? (published.reduce((n, s) => n + Number(s.rating), 0) / published.length).toFixed(1)
    : "—";

  if (!isLoading && !profile) {
    return (
      <div className="relative mx-auto max-w-lg px-4 pt-40 pb-32 text-center">
        <Atmosphere />
        <h1 className="font-display text-4xl eerie-text">No desk here yet</h1>
        <p className="mt-4 text-sm text-muted-foreground">Sign in to see your writing stats.</p>
        <Button variant="hero" size="lg" className="mt-8" asChild>
          <Link to="/auth">Sign in</Link>
        </Button>
      </div>
    );
  }

  const stats = [
    { label: "Total reads", value: compactNumber(reads), icon: Eye },
    { label: "Published", value: String(published.length), icon: PenLine },
    { label: "Avg rating", value: avgRating, icon: Star },
    { label: "Followers", value: compactNumber(follows.data?.followers ?? 0), icon: Users },
  ];

  return (
    <div className="relative">
      <Atmosphere />
      <div className="relative mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6">
        <SectionHeader
          eyebrow={`@${profile?.username ?? ""}`}
          title="Writer dashboard."
          subtitle="What the dark is doing with your words."
          action={
            <Button variant="hero" asChild>
              <Link to="/write">
                <PenLine /> New story
              </Link>
            </Button>
          }
        />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="ink-panel candle rounded-lg p-5">
              <s.icon className="size-4 text-accent" />
              <p className="mt-4 font-display text-3xl">{s.value}</p>
              <p className="eyebrow mt-1 text-[10px]">{s.label}</p>
            </div>
          ))}
        </div>

        <hr className="blood-rule my-12" />

        {/* ── DRAFTS ── */}
        <div className="flex items-center justify-between">
          <h2 className="font-title text-2xl flex items-center gap-2">
            <FileText className="size-5 text-accent" /> Drafts
            {drafts.length > 0 && (
              <span className="ml-1 rounded-full bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent">
                {drafts.length}
              </span>
            )}
          </h2>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/write" search={{ type: "blog" }}><PenLine className="size-3.5" /> New blog</Link>
            </Button>
            <Button variant="hero" size="sm" asChild>
              <Link to="/write"><PenLine className="size-3.5" /> New story</Link>
            </Button>
          </div>
        </div>

        <div className="mt-4">
          {stories.isLoading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-faint">
              <Loader2 className="size-4 animate-spin" /> Loading your stories…
            </div>
          ) : stories.isError ? (
            <div className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-6 text-sm text-destructive">
              Could not load stories — {(stories.error as Error)?.message ?? "unknown error"}
            </div>
          ) : drafts.length ? (
            <ul className="space-y-3">
              {drafts.map((s) => (
                <li key={s.id} className="ink-panel flex flex-wrap items-center gap-4 rounded-lg p-3">
                  <img
                    src={coverFor(s.cover_key)}
                    alt={s.title}
                    loading="lazy"
                    className="size-16 shrink-0 rounded object-cover opacity-80"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-title text-lg">{s.title}</p>
                    <p className="mt-0.5 text-xs text-faint">
                      {timeAgo(s.created_at)} · {s.reading_minutes} min ·{" "}
                      <Badge variant="outline" className={`${STATUS_TONE[s.status] ?? ""} ml-1`}>
                        {s.status.replace("_", " ")}
                      </Badge>
                    </p>
                  </div>
                  <Link
                    to="/edit/$slug"
                    params={{ slug: s.slug }}
                    className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent/85"
                  >
                    Edit draft →
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-faint">
              No drafts yet.{" "}
              <Link to="/write" className="font-medium text-accent hover:underline">
                Start a new story
              </Link>{" "}
              — it auto-saves as you write.
            </div>
          )}
        </div>

        <hr className="blood-rule my-12" />

        {/* ── PUBLISHED ── */}
        <h2 className="font-title text-2xl">Published</h2>
        <div className="mt-4">
          {published.length ? (
            <ul className="space-y-3">
              {published.map((s) => (
                <li key={s.id} className="ink-panel flex flex-wrap items-center gap-4 rounded-lg p-3">
                  <img
                    src={coverFor(s.cover_key)}
                    alt={s.title}
                    loading="lazy"
                    className="size-16 shrink-0 rounded object-cover opacity-80"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      to="/story/$slug"
                      params={{ slug: s.slug }}
                      className="haunt-hover font-title text-lg"
                    >
                      {s.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-faint">
                      {timeAgo(s.created_at)} · {s.reading_minutes} min
                    </p>
                  </div>
                  <div className="flex items-center gap-5 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Eye className="size-3" /> {compactNumber(s.view_count)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-gold">
                      <Star className="size-3 fill-current" /> {s.rating}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-faint">No published stories yet.</p>
          )}
        </div>

        <hr className="blood-rule my-12" />

        <div className="ink-panel rounded-lg p-6">
          <MessageSquare className="size-4 text-accent" />
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">
            Readers react and comment on every published story. Open a story to see who's been
            reading in the dark.
          </p>
        </div>
      </div>
    </div>
  );
}
