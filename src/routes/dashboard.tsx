import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Eye, MessageSquare, PenLine, Star, Users } from "lucide-react";
import { followStatsQuery, myStoriesQuery } from "@/lib/data";
import { useProfile } from "@/hooks/use-auth";
import { compactNumber, timeAgo } from "@/lib/format";
import { coverFor } from "@/lib/covers";
import { Atmosphere, SectionHeader } from "@/components/atmosphere";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
  head: () => ({
    meta: [
      { title: "Writer Dashboard — Nocturne" },
      {
        name: "description",
        content: "Track reads, ratings and followers across every horror story you've published.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Writer Dashboard — Nocturne" },
      { property: "og:description", content: "Your stories, reads and followers on Nocturne." },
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
  const reads = list.reduce((n, s) => n + s.view_count, 0);
  const published = list.filter((s) => s.status === "published");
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

        <h2 className="font-title text-2xl">Your stories</h2>
        <div className="mt-5">
          {list.length ? (
            <ul className="space-y-3">
              {list.map((s) => (
                <li
                  key={s.id}
                  className="ink-panel flex flex-wrap items-center gap-4 rounded-lg p-3"
                >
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
                      {timeAgo(s.created_at)} · {s.reading_minutes} min ·{" "}
                      {s.is_series ? "Series" : "Standalone"}
                    </p>
                  </div>
                  <div className="flex items-center gap-5 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Eye className="size-3" /> {compactNumber(s.view_count)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-gold">
                      <Star className="size-3 fill-current" /> {s.rating}
                    </span>
                    <Badge variant="outline" className={STATUS_TONE[s.status] ?? ""}>
                      {s.status.replace("_", " ")}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="You haven't written yet"
              line="Every haunting starts with a first sentence."
              ctaLabel="Start writing"
              ctaTo="/write"
            />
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
