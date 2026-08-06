import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { coverFor } from "@/lib/covers";
import { useT } from "@/hooks/use-language";

type Category = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  image_key: string | null;
};

const GENRE_LABELS: Record<string, string> = {
  "true-encounters":      "True account",
  "paranormal":           "Supernatural",
  "indian-folklore":      "Folklore",
  "haunted-places":       "Location",
  "psychological-horror": "Psychological",
  "urban-legends":        "Legend",
  "village-horror":       "Rural dread",
  "hostel-stories":       "Campus horror",
  "train-stories":        "Transit",
  "short-horror":         "Flash horror",
  "supernatural":         "Other realm",
  "mystery":              "Unsolved",
  "panchatra":            "Ancient",
  "indian-mythology":     "Mythology",
};

function CategoryCard({ c, i, total }: { c: Category; i: number; total: number }) {
  const isWide = i === 0 || i === total - 1;

  return (
    <Link
      to="/discover"
      search={{ category: c.slug }}
      className={cn(
        "group relative block overflow-hidden rounded-2xl border border-white/[0.08] bg-black",
        "transition-all duration-500 hover:border-accent/40",
        "hover:shadow-[0_0_50px_-12px_oklch(0.487_0.191_25.8/0.55)]",
        isWide
          ? "col-span-2 aspect-[2/1] md:col-span-1 md:aspect-square lg:col-span-2 lg:aspect-[2/1]"
          : "aspect-square",
      )}
    >
      {/* ── Scanlines overlay (horror atmosphere) ── */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-700 group-hover:opacity-100"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, oklch(0 0 0/0%) 0px, oklch(0 0 0/0%) 2px, oklch(0 0 0/18%) 3px, oklch(0 0 0/0%) 4px)",
        }}
      />

      {/* ── Ordinal number watermark ── */}
      <span
        aria-hidden
        className="pointer-events-none absolute right-3 top-0 z-10 select-none font-display font-black leading-none text-white/[0.06] transition-all duration-700 group-hover:scale-105 group-hover:text-white/[0.13]"
        style={{ fontSize: "clamp(3.5rem, 8vw, 5.5rem)" }}
      >
        {String(i + 1).padStart(2, "0")}
      </span>

      {/* ── Genre badge ── */}
      {GENRE_LABELS[c.slug] && (
        <span className="absolute left-3 top-3 z-10 rounded-full border border-white/10 bg-black/60 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-white/55 backdrop-blur-md transition-colors duration-300 group-hover:border-accent/30 group-hover:text-white/80">
          {GENRE_LABELS[c.slug]}
        </span>
      )}

      {/* ── Background image ── */}
      <img
        src={coverFor(c.image_key)}
        alt=""
        loading="lazy"
        width={640}
        height={480}
        className="absolute inset-0 size-full object-cover opacity-70 transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 group-hover:opacity-90"
      />

      {/* ── Base dark gradient ── */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/20 to-transparent" />

      {/* ── Crimson ember gradient (hover reveal) ── */}
      <div className="absolute inset-0 bg-gradient-to-t from-accent/20 via-transparent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />

      {/* ── Top crimson hairline (hover reveal) ── */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 z-10 h-0.5 bg-gradient-to-r from-transparent via-accent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100"
      />

      {/* ── Bottom text panel ── */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-4">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-base font-semibold leading-tight text-white sm:text-lg">
              {c.name}
            </h3>
            {/* Description slides up on hover */}
            <div className="grid grid-rows-[0fr] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:grid-rows-[1fr]">
              <p className="overflow-hidden pt-1.5 text-[11px] leading-relaxed text-white/55">
                {c.description}
              </p>
            </div>
          </div>

          {/* Explore arrow — slides in from right on hover */}
          <span className="grid size-8 shrink-0 translate-x-12 place-items-center rounded-full border border-white/10 bg-black/50 opacity-0 backdrop-blur-sm transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0 group-hover:border-accent/40 group-hover:bg-accent/15 group-hover:opacity-100">
            <ArrowUpRight className="size-4 text-white" />
          </span>
        </div>
      </div>
    </Link>
  );
}

const HIDDEN = new Set(["short-horror", "supernatural"]);

export function CategoryGrid({ categories }: { categories: Category[] }) {
  const [showAll, setShowAll] = useState(false);
  const t = useT();

  const visible = showAll ? categories : categories.filter((c) => !HIDDEN.has(c.slug));
  const hiddenCount = categories.filter((c) => HIDDEN.has(c.slug)).length;

  if (categories.length === 0) return null;

  return (
    <div>
      {/* View more / less toggle */}
      {hiddenCount > 0 && (
        <div className="mb-4 flex items-center justify-end">
          <button
            onClick={() => setShowAll((v) => !v)}
            className="group flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-1.5 text-[12px] font-medium text-muted-foreground transition-all duration-200 hover:border-accent/40 hover:text-foreground"
          >
            {showAll ? (
              <>
                <ChevronUp className="size-3.5 transition-transform duration-200" />
                {t.categories.showLess}
              </>
            ) : (
              <>
                <ChevronDown className="size-3.5 transition-transform duration-200" />
                {t.categories.viewAll(categories.length)}
              </>
            )}
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {visible.map((c, i) => (
          <CategoryCard key={c.id} c={c} i={i} total={visible.length} />
        ))}
      </div>
    </div>
  );
}
