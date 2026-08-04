import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { categoriesQuery, storiesQuery, type DiscoverFilters } from "@/lib/data";
import { StoryCard, StoryCardSkeleton } from "@/components/story-card";
import { SectionHeader } from "@/components/atmosphere";
import { EmptyState } from "@/components/empty-state";
import { cn } from "@/lib/utils";

type Search = {
  category?: string | undefined;
  sort?: DiscoverFilters["sort"];
  type?: DiscoverFilters["type"];
  length?: DiscoverFilters["length"];
};

export const Route = createFileRoute("/discover")({
  component: Discover,
  validateSearch: (s: Record<string, unknown>): Search => ({
    category: typeof s['category'] === "string" ? s['category'] : undefined,
    sort: (s['sort'] as Search["sort"]) ?? "trending",
    type: (s['type'] as Search["type"]) ?? "all",
    length: (s['length'] as Search["length"]) ?? "all",
  }),
  head: () => ({
    meta: [
      { title: "Discover Horror Stories — Nocturne" },
      {
        name: "description",
        content: "Filter horror fiction and true encounters by category, length, language and rating.",
      },
      { property: "og:title", content: "Discover Horror Stories — Nocturne" },
      { property: "og:description", content: "Browse trending, newest and highest-rated horror." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/discover" },
    ],
    links: [{ rel: "canonical", href: "/discover" }],
  }),
});

const SORTS = [
  ["trending", "Trending"],
  ["newest", "Newest"],
  ["most_read", "Most read"],
  ["top_rated", "Highest rated"],
] as const;

const TYPES = [
  ["all", "Everything"],
  ["true_experience", "True stories"],
  ["fiction", "Fiction"],
] as const;

const LENGTHS = [
  ["all", "Any length"],
  ["short", "Short reads"],
  ["long", "Long reads"],
] as const;

function Chip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-full border px-4 py-1.5 text-xs transition-colors",
        active
          ? "border-accent/60 bg-primary/20 text-foreground"
          : "border-border text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}

function Discover() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/discover" });
  const categories = useQuery(categoriesQuery());
  const stories = useQuery(storiesQuery(search, 48));

  const set = (patch: Partial<Search>) =>
    navigate({ search: { ...search, ...patch } });

  return (
    <div className="mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6">
      <SectionHeader
        eyebrow="Discover"
        title="Find what you're not ready for."
        subtitle="Filter by mood, length and truth."
      />

      <div className="space-y-3 border-y border-border py-5">
        <div className="flex flex-wrap gap-2">
          {SORTS.map(([v, l]) => (
            <Chip key={v} active={search.sort === v} label={l} onClick={() => set({ sort: v })} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {TYPES.map(([v, l]) => (
            <Chip key={v} active={search.type === v} label={l} onClick={() => set({ type: v })} />
          ))}
          {LENGTHS.map(([v, l]) => (
            <Chip key={v} active={search.length === v} label={l} onClick={() => set({ length: v })} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip
            active={!search.category}
            label="All categories"
            onClick={() => set({ category: undefined })}
          />
          {(categories.data ?? []).map((c) => (
            <Chip
              key={c.id}
              active={search.category === c.slug}
              label={c.name}
              onClick={() => set({ category: c.slug })}
            />
          ))}
        </div>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stories.isLoading
          ? Array.from({ length: 8 }).map((_, i) => <StoryCardSkeleton key={i} />)
          : (stories.data ?? []).map((s) => <StoryCard key={s.id} story={s} />)}
      </div>

      {!stories.isLoading && (stories.data ?? []).length === 0 && (
        <div className="mt-10">
          <EmptyState
            title="Nothing here… yet."
            line="No story matches those filters. Loosen them, or write the one that's missing."
            ctaLabel="Write a story"
            ctaTo="/write"
          />
        </div>
      )}
    </div>
  );
}
