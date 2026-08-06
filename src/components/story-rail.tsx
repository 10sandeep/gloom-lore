import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { StoryRow } from "@/lib/data";
import { StoryCard, StoryCardSkeleton } from "@/components/story-card";
import { Button } from "@/components/ui/button";

export function StoryRail({
  stories,
  loading,
  rankOffset = 0,
}: {
  stories: StoryRow[];
  loading?: boolean;
  rankOffset?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: 1 | -1) =>
    ref.current?.scrollBy({ left: dir * (ref.current.clientWidth * 0.8), behavior: "smooth" });

  return (
    <div className="relative">
      {/* Nav buttons */}
      <div className="mb-3 hidden justify-end gap-2 md:flex">
        <Button variant="outline" size="icon" aria-label="Scroll left" onClick={() => scrollBy(-1)}>
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="icon" aria-label="Scroll right" onClick={() => scrollBy(1)}>
          <ChevronRight />
        </Button>
      </div>

      {/* Fade edges on desktop */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-8 bg-gradient-to-r from-background to-transparent sm:block" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-12 bg-gradient-to-l from-background to-transparent sm:block" />

      <div
        ref={ref}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0"
      >
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="w-[62vw] shrink-0 snap-start sm:w-[300px]">
                <StoryCardSkeleton />
              </div>
            ))
          : stories.map((s, i) => (
              <div key={s.id} className="w-[62vw] shrink-0 snap-start sm:w-[300px]">
                {rankOffset ? (
                  <StoryCard story={s} rank={rankOffset + i + 1} />
                ) : (
                  <StoryCard story={s} />
                )}
              </div>
            ))}
      </div>
    </div>
  );
}
