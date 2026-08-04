import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { StoryRow } from "@/lib/data";
import { StoryCard, StoryCardSkeleton } from "@/components/story-card";
import { Button } from "@/components/ui/button";

export function StoryRail({
  stories,
  loading,
}: {
  stories: StoryRow[];
  loading?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: 1 | -1) =>
    ref.current?.scrollBy({ left: dir * (ref.current.clientWidth * 0.8), behavior: "smooth" });

  return (
    <div className="relative">
      <div className="mb-3 hidden justify-end gap-2 md:flex">
        <Button variant="outline" size="icon" aria-label="Scroll left" onClick={() => scrollBy(-1)}>
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="icon" aria-label="Scroll right" onClick={() => scrollBy(1)}>
          <ChevronRight />
        </Button>
      </div>
      <div
        ref={ref}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0"
      >
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="w-[62vw] shrink-0 snap-start sm:w-[280px]">
                <StoryCardSkeleton />
              </div>
            ))
          : stories.map((s) => (
              <div key={s.id} className="w-[62vw] shrink-0 snap-start sm:w-[280px]">
                <StoryCard story={s} />
              </div>
            ))}
      </div>
    </div>
  );
}
