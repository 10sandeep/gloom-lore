import { Link } from "@tanstack/react-router";
import { ArrowRight, MapPin, ShieldCheck } from "lucide-react";
import type { StoryRow } from "@/lib/data";

export function EncounterCard({ story }: { story: StoryRow }) {
  return (
    <article className="horror-card grain scanlines relative flex flex-col justify-between overflow-hidden rounded-lg border border-border bg-card p-6">
      {/* Decorative giant opening quote mark */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-8 left-2 select-none font-display text-[10rem] leading-none text-accent opacity-[0.07]"
      >
        &#8220;
      </span>

      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <h3 className="eerie-text font-display text-2xl leading-tight uppercase">{story.title}</h3>
          <span
            className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] tracking-wider uppercase ${
              story.is_verified
                ? "border-gold/40 bg-gold/10 text-gold"
                : "border-border bg-elevated/40 text-faint"
            }`}
          >
            <ShieldCheck className="size-3" />
            {story.is_verified ? "Verified" : "Unverified"}
          </span>
        </div>

        {story.location && (
          <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="size-3 text-accent" /> {story.location}
          </p>
        )}

        {/* Story excerpt — large display italic for atmosphere */}
        <p className="mt-5 font-display text-[1.05rem] font-normal leading-relaxed text-muted-foreground italic">
          &#8220;{story.description}&#8221;
        </p>
      </div>

      <div className="mt-7 flex items-center justify-between border-t border-border pt-4">
        <span className="text-[11px] tracking-wide text-faint">
          {story.is_anonymous ? "Anonymous" : (story.profiles?.display_name ?? "Anonymous")}
        </span>
        <Link
          to="/story/$slug"
          params={{ slug: story.slug }}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] uppercase text-muted-foreground transition-colors duration-300 hover:text-accent"
        >
          Read experience <ArrowRight className="size-3" />
        </Link>
      </div>
    </article>
  );
}
