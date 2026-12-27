import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PenLine } from "lucide-react";
import { storiesQuery } from "@/lib/data";
import { StoryCard, StoryCardSkeleton } from "@/components/story-card";
import { SectionHeader } from "@/components/atmosphere";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { absoluteUrl } from "@/lib/seo";
import { loadOnServer } from "@/lib/ssr";

export const Route = createFileRoute("/blogs")({
  component: BlogsPage,
  loader: ({ context: { queryClient } }) =>
    loadOnServer(() =>
      Promise.all([
        queryClient.ensureQueryData(storiesQuery({ type: "blog", sort: "newest" }, 48)),
      ]),
    ),
  head: () => ({
    meta: [
      { title: "Blogs — Real Experiences | Galpalipi" },
      {
        name: "description",
        content: "Travel, work, family, college, life — real experiences shared by the Galpalipi community.",
      },
      { property: "og:title", content: "Blogs — Galpalipi" },
      { property: "og:description", content: "Real experiences, in people's own words." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: absoluteUrl("/blogs") },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/blogs") }],
  }),
});

function BlogsPage() {
  const { data = [], isLoading, isError } = useQuery(
    storiesQuery({ type: "blog", sort: "newest" }, 48),
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6">
      <SectionHeader
        eyebrow="Blogs"
        title="Real life, in your own words."
        subtitle="Travel, work, family, college, love, loss — share any experience you've had."
      />
      <Button variant="hero" size="lg" className="mb-10" asChild>
        <Link to="/write" search={{ type: "blog" }}>
          <PenLine className="size-4" /> Write a blog
        </Link>
      </Button>

      {isError ? (
        <EmptyState title="Blogs couldn't load." line="Please refresh the page and try again." />
      ) : !isLoading && data.length === 0 ? (
        <EmptyState title="No blogs yet." line="Be the first to share an experience." />
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <StoryCardSkeleton key={i} />)
            : data.map((s) => <StoryCard key={s.id} story={s} />)}
        </div>
      )}
    </div>
  );
}
