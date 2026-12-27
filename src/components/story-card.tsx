import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, BookOpen, Clock, Eye, Star, Users } from "lucide-react";
import type { StoryRow } from "@/lib/data";
import { coverFor } from "@/lib/covers";
import { compactNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export function StoryCard({
  story,
  className,
  size = "default",
  rank,
}: {
  story: StoryRow;
  className?: string;
  size?: "default" | "wide";
  rank?: number;
}) {
  return (
    <Link
      to="/story/$slug"
      params={{ slug: story.slug }}
      className={cn(
        "group horror-card grain relative block overflow-hidden rounded-3xl border border-white/10 bg-black shadow-xl",
        size === "wide" ? "aspect-[16/9]" : "aspect-[2/3]",
        className,
      )}
    >
      {/* Rank watermark */}
      {rank && (
        <span className="pointer-events-none absolute left-4 top-4 z-10 select-none font-display text-[5rem] font-bold leading-none text-white/[0.06]">
          {String(rank).padStart(2, "0")}
        </span>
      )}

      {/* Crimson hairline reveal on hover */}
      <div className="absolute inset-x-0 top-0 z-20 h-0.5 bg-gradient-to-r from-transparent via-accent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />

      {/* Cover */}
      <img
        src={coverFor(story.cover_key)}
        alt={story.title}
        loading="lazy"
        width={800}
        height={1200}
        className="absolute inset-0 size-full object-cover opacity-80 transition-all duration-[1.6s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 group-hover:opacity-95"
      />

      {/* Base gradient — dark bottom for legibility */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/10" />

      {/* Crimson ember — blooms on hover */}
      <div className="absolute inset-0 bg-gradient-to-t from-accent/18 via-transparent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />

      {/* ── Top badges ── */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between p-4">
        <span className="rounded-full bg-black/55 px-3 py-1 text-[9px] font-bold tracking-[0.22em] uppercase text-white/80 backdrop-blur-md">
          {story.story_type === "blog" ? "Blog" : (story.categories?.name ?? "Horror")}
          {story.story_type === "true_experience" && (
            <span className="ml-1.5 text-accent">· True</span>
          )}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-gold backdrop-blur-md">
          <Star className="size-2.5 fill-current" />
          {story.rating}
        </span>
      </div>

      {/* ── Bottom info panel ── */}
      <div className="absolute inset-x-0 bottom-0 z-10">
        <div className="px-5 pb-5 pt-20 bg-gradient-to-t from-black/[0.97] via-black/75 to-transparent backdrop-blur-[2px]">
          <h3 className="font-display text-[1.2rem] font-semibold leading-tight text-white drop-shadow-sm sm:text-xl">
            {story.title}
          </h3>
          <p className="mt-1.5 flex items-center gap-1 text-[11px] text-white/55">
            by {story.profiles?.display_name ?? "Anonymous"}
            {story.profiles?.is_verified_writer && (
              <BadgeCheck className="size-3 text-gold" />
            )}
          </p>
          <div className="mt-2.5 flex items-center gap-4 text-[10px] text-white/38">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" /> {story.reading_minutes} min
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="size-3" /> {compactNumber(story.view_count)}
            </span>
          </div>

          {/* Hover reveal — description + CTA */}
          <div className="grid grid-rows-[0fr] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:grid-rows-[1fr]">
            <div className="overflow-hidden">
              <p className="mt-3 line-clamp-2 text-[11px] leading-relaxed text-white/50">
                {story.description}
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.22em] uppercase text-accent">
                Read now <ArrowRight className="size-3" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function StoryCardSkeleton({ wide }: { wide?: boolean }) {
  return (
    <div className={cn("animate-pulse overflow-hidden rounded-3xl bg-elevated", wide ? "aspect-[16/9]" : "aspect-[2/3]")}>
      <div className="flex h-full flex-col justify-end gap-3 p-5">
        <div className="h-2 w-14 rounded-full bg-muted" />
        <div className="h-5 w-4/5 rounded bg-muted" />
        <div className="h-2 w-1/2 rounded bg-muted" />
      </div>
    </div>
  );
}

/* ─── Horizontal list card ──────────────────────────────── */

export function StoryListCard({ story, className }: { story: StoryRow; className?: string }) {
  const chapters = Math.max(1, Math.round(story.reading_minutes / 8));
  const readers  = Math.round(story.view_count * 0.62);

  return (
    <Link
      to="/story/$slug"
      params={{ slug: story.slug }}
      className={cn(
        "group relative flex gap-4 rounded-2xl border border-border bg-card p-4 transition-all duration-300 hover:border-accent/35 hover:shadow-xl hover:shadow-black/[0.07]",
        className,
      )}
    >
      <div className="relative shrink-0 overflow-hidden rounded-xl bg-black">
        <img
          src={coverFor(story.cover_key)}
          alt={story.title}
          loading="lazy"
          width={112}
          height={152}
          className="h-[152px] w-28 object-cover opacity-90 transition-transform duration-700 group-hover:scale-[1.06] group-hover:opacity-100"
        />
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/70 py-1.5 text-[10px] font-semibold text-white backdrop-blur-sm">
          <BookOpen className="size-3 text-accent" />
          <span>{chapters} ch</span>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        {story.categories?.name && (
          <span className="mb-1.5 self-start rounded-full bg-primary/10 px-2.5 py-0.5 text-[9px] font-bold tracking-[0.18em] uppercase text-primary">
            {story.categories.name}
            {story.story_type === "true_experience" && " · True"}
          </span>
        )}
        <h3 className="line-clamp-2 font-display text-[1.05rem] font-semibold leading-snug transition-colors duration-300 group-hover:text-primary">
          {story.title}
        </h3>
        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
          {story.profiles?.display_name ?? "Anonymous"}
          {story.profiles?.is_verified_writer && <BadgeCheck className="size-3 text-gold" />}
        </p>
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {story.description}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-[11px] text-faint">
          <span className="inline-flex items-center gap-1 font-semibold text-gold">
            <Star className="size-3 fill-current" /> {story.rating}
          </span>
          <span className="text-border">·</span>
          <span className="inline-flex items-center gap-1"><Eye className="size-3" /> {compactNumber(story.view_count)}</span>
          <span className="text-border">·</span>
          <span className="inline-flex items-center gap-1"><Users className="size-3" /> {compactNumber(readers)}</span>
          <span className="text-border">·</span>
          <span className="inline-flex items-center gap-1"><Clock className="size-3" /> {story.reading_minutes} min</span>
        </div>
      </div>
    </Link>
  );
}

export function StoryListCardSkeleton() {
  return (
    <div className="flex animate-pulse gap-4 rounded-2xl border border-border bg-card p-4">
      <div className="h-[152px] w-28 shrink-0 rounded-xl bg-elevated" />
      <div className="flex flex-1 flex-col gap-2.5 py-1">
        <div className="h-2.5 w-1/4 rounded-full bg-elevated" />
        <div className="h-5 w-3/4 rounded-lg bg-elevated" />
        <div className="h-2.5 w-1/3 rounded-full bg-elevated" />
        <div className="mt-1 space-y-2">
          <div className="h-2.5 w-full rounded bg-elevated" />
          <div className="h-2.5 w-5/6 rounded bg-elevated" />
        </div>
        <div className="mt-auto h-2.5 w-2/3 rounded-full bg-elevated" />
      </div>
    </div>
  );
}
