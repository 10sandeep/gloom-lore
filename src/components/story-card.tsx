import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Clock, Eye, Star } from "lucide-react";
import type { StoryRow } from "@/lib/data";
import { coverFor } from "@/lib/covers";
import { compactNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export function StoryCard({
  story,
  className,
  size = "default",
}: {
  story: StoryRow;
  className?: string;
  size?: "default" | "wide";
}) {
  return (
    <Link
      to="/story/$slug"
      params={{ slug: story.slug }}
      className={cn(
        "group lift grain relative block overflow-hidden rounded-lg border border-border bg-card",
        size === "wide" ? "aspect-[16/10]" : "aspect-[2/3]",
        className,
      )}
    >
      <img
        src={coverFor(story.cover_key)}
        alt={story.title}
        loading="lazy"
        width={1024}
        height={1280}
        className="absolute inset-0 size-full object-cover opacity-70 transition-all duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 group-hover:opacity-90"
      />
      <div className="card-veil absolute inset-0" />

      <div className="absolute inset-x-0 bottom-0 p-5">
        <p className="eyebrow text-[10px]">
          {story.categories?.name ?? "Horror"}
          {story.story_type === "true_experience" && (
            <span className="ml-2 text-accent">· True</span>
          )}
        </p>
        <h3 className="mt-2 font-display text-xl leading-tight text-foreground sm:text-2xl">
          {story.title}
        </h3>
        <p className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
          by {story.profiles?.display_name ?? "Anonymous"}
          {story.profiles?.is_verified_writer && (
            <BadgeCheck className="size-3.5 text-gold" aria-label="Verified writer" />
          )}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-faint">
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3" /> {story.reading_minutes} min
          </span>
          <span className="inline-flex items-center gap-1">
            <Eye className="size-3" /> {compactNumber(story.view_count)}
          </span>
          <span className="inline-flex items-center gap-1 text-gold">
            <Star className="size-3 fill-current" /> {story.rating}
          </span>
        </div>

        <div className="grid grid-rows-[0fr] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:grid-rows-[1fr]">
          <div className="overflow-hidden">
            <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {story.description}
            </p>
            <span className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] text-foreground uppercase">
              Read now <ArrowRight className="size-3" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function StoryCardSkeleton({ wide }: { wide?: boolean }) {
  return (
    <div
      className={cn(
        "animate-pulse overflow-hidden rounded-lg border border-border bg-card",
        wide ? "aspect-[16/10]" : "aspect-[2/3]",
      )}
    >
      <div className="flex h-full flex-col justify-end gap-3 p-5">
        <div className="h-2 w-16 rounded bg-elevated" />
        <div className="h-5 w-4/5 rounded bg-elevated" />
        <div className="h-2 w-1/2 rounded bg-elevated" />
      </div>
    </div>
  );
}
