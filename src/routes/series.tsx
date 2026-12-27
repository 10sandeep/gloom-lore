import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Layers } from "lucide-react";
import { seriesQuery } from "@/lib/data";
import { StoryCard, StoryCardSkeleton } from "@/components/story-card";
import { Atmosphere, SectionHeader } from "@/components/atmosphere";
import { EmptyState } from "@/components/empty-state";
import { absoluteUrl } from "@/lib/seo";
import { loadOnServer } from "@/lib/ssr";

export const Route = createFileRoute("/series")({
  component: SeriesPage,
  loader: ({ context: { queryClient } }) =>
    loadOnServer(() =>
      Promise.all([
        queryClient.ensureQueryData(seriesQuery()),
      ]),
    ),
  head: () => ({
    meta: [
      { title: "Horror Series — Multi-Chapter Nightmares | Galpalipi" },
      {
        name: "description",
        content:
          "Long-form horror told chapter by chapter. Follow serialised hauntings that get worse the deeper you go.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Horror Series — Galpalipi" },
      { property: "og:description", content: "Multi-chapter horror serials that unravel slowly." },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/series") }],
  }),
});

function SeriesPage() {
  const { data = [], isLoading } = useQuery(seriesQuery());

  return (
    <div className="relative">
      <Atmosphere />
      <div className="relative mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6">
        <p className="eyebrow mb-3 inline-flex items-center gap-2">
          <Layers className="size-3" /> Serialised horror
        </p>
        <SectionHeader
          title="It doesn't end in one sitting."
          subtitle="Multi-chapter hauntings that unfold slowly, one night at a time."
        />

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <StoryCardSkeleton key={i} />
            ))}
          </div>
        ) : data.length ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {data.map((s) => (
              <StoryCard key={s.id} story={s} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No series yet"
            line="Nobody has dared stretch a nightmare across chapters."
            ctaLabel="Write the first"
            ctaTo="/write"
          />
        )}

        <div className="mt-16 text-center">
          <p className="text-sm text-muted-foreground">
            Reading something standalone instead?{" "}
            <Link to="/discover" className="text-accent underline-offset-4 hover:underline">
              Browse everything
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
