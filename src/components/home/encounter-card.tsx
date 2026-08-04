import { Link } from "@tanstack/react-router";
import { ArrowRight, MapPin, ShieldCheck } from "lucide-react";
import type { StoryRow } from "@/lib/data";

export function EncounterCard({ story }: { story: StoryRow }) {
  return (
    <article className="lift grain relative flex flex-col justify-between overflow-hidden rounded-lg border border-border bg-card p-6">
      <div>
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-2xl leading-tight uppercase">{story.title}</h3>
          <span
            className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] tracking-wider uppercase ${
              story.is_verified
                ? "border-gold/40 text-gold"
                : "border-border text-faint"
            }`}
          >
            <ShieldCheck className="size-3" />
            {story.is_verified ? "Verified" : "Unverified"}
          </span>
        </div>
        {story.location && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="size-3" /> {story.location}
          </p>
        )}
        <p className="mt-5 font-display text-lg leading-relaxed text-muted-foreground italic">
          “{story.description}”
        </p>
      </div>
      <div className="mt-7 flex items-center justify-between border-t border-border pt-4">
        <span className="text-[11px] text-faint">
          {story.is_anonymous ? "Anonymous" : (story.profiles?.display_name ?? "Anonymous")}
        </span>
        <Link
          to="/story/$slug"
          params={{ slug: story.slug }}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors hover:text-accent"
        >
          Read experience <ArrowRight className="size-3" />
        </Link>
      </div>
    </article>
  );
}
