import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { categoriesQuery, storiesQuery, type DiscoverFilters } from "@/lib/data";
import { useLanguage, useT } from "@/hooks/use-language";
import { StoryListCard, StoryListCardSkeleton } from "@/components/story-card";
import { SectionHeader } from "@/components/atmosphere";
import { EmptyState } from "@/components/empty-state";
import { cn } from "@/lib/utils";
import { pageSeo } from "@/lib/seo";
import { loadOnServer } from "@/lib/ssr";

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
  loaderDeps: ({ search }) => search,
  loader: async ({ context: { queryClient }, deps }) => {
    let empty = false;
    await loadOnServer(async () => {
      const [stories] = await Promise.all([
        // "all" is the language every visitor starts with
        queryClient.ensureQueryData(storiesQuery({ ...deps, language: "all" }, 48)),
        queryClient.ensureQueryData(categoriesQuery()),
      ]);
      empty = stories.length === 0;
    });
    return { empty };
  },
  head: ({ match, loaderData }) => {
    const { category } = match.search;
    const name = category
      ?.split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    return pageSeo({
      title: name ? `${name} — Read Free Stories | Galpalipi` : "Discover Horror Stories — Galpalipi",
      description: name
        ? `Read free ${name} stories by Indian writers on Galpalipi — trending, newest and highest rated.`
        : "Filter horror fiction and true encounters by category, length, language and rating.",
      // Sort and length only reorder a list, so they share its address
      path: category ? `/discover?category=${encodeURIComponent(category)}` : "/discover",
      noindex: loaderData?.empty ?? false,
    });
  },
});

function Chip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-all duration-200",
        active
          ? "border-transparent bg-primary text-primary-foreground shadow-sm"
          : "border-border bg-card text-muted-foreground hover:border-accent/35 hover:bg-elevated hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}

function Discover() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/discover" });
  const { lang, current: langInfo } = useLanguage();
  const t = useT();
  const categories = useQuery(categoriesQuery());
  const stories = useQuery(
    storiesQuery({ ...search, language: lang as DiscoverFilters["language"] }, 48),
  );

  const set = (patch: Partial<Search>) =>
    navigate({ search: { ...search, ...patch } });

  const SORTS: [string, string][] = [
    ["trending", t.discover.trending],
    ["newest", t.discover.newest],
    ["most_read", t.discover.mostRead],
    ["top_rated", t.discover.highestRated],
  ];
  const TYPES: [string, string][] = [
    ["all", t.discover.everything],
    ["true_experience", t.discover.trueStories],
    ["fiction", t.discover.fiction],
    ["blog", t.nav.blogs],
  ];
  const LENGTHS: [string, string][] = [
    ["all", t.discover.anyLength],
    ["short", t.discover.shortReads],
    ["long", t.discover.longReads],
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6">
      <SectionHeader
        eyebrow={t.discover.eyebrow}
        title={t.discover.title}
        subtitle={t.discover.subtitle}
      />

      {/* Filter bar */}
      <div className="space-y-3 rounded-2xl border border-border bg-card px-4 py-4 sm:px-5">
        {/* Row 1: Sort */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-14 shrink-0 text-[10px] font-semibold uppercase tracking-widest text-faint">{t.discover.sort}</span>
          <div className="flex flex-wrap gap-1.5">
            {SORTS.map(([v, l]) => (
              <Chip key={v} active={search.sort === v} label={l} onClick={() => set({ sort: v as Search["sort"] })} />
            ))}
          </div>
        </div>

        <div className="h-px bg-border" />

        {/* Row 2: Type + Length */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-14 shrink-0 text-[10px] font-semibold uppercase tracking-widest text-faint">{t.discover.type}</span>
          <div className="flex flex-wrap gap-1.5">
            {TYPES.map(([v, l]) => (
              <Chip key={v} active={search.type === v} label={l} onClick={() => set({ type: v as Search["type"] })} />
            ))}
            <span className="mx-1 text-border">|</span>
            {LENGTHS.map(([v, l]) => (
              <Chip key={v} active={search.length === v} label={l} onClick={() => set({ length: v as Search["length"] })} />
            ))}
          </div>
        </div>

        <div className="h-px bg-border" />

        {/* Row 3: Category */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-14 shrink-0 text-[10px] font-semibold uppercase tracking-widest text-faint">{t.discover.genre}</span>
          <div className="flex flex-wrap gap-1.5">
            <Chip
              active={!search.category}
              label={t.discover.all}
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

        {/* Language banner — only shown when non-default language is active */}
        {lang !== "all" && (
          <div className="flex items-center gap-2 rounded-xl bg-primary/8 px-3 py-2">
            <span className="text-sm">{langInfo.flag}</span>
            <span className="text-xs font-medium text-primary">
              Showing {langInfo.label} stories — change in the navbar language picker
            </span>
          </div>
        )}
      </div>

      {/* Results count */}
      {!stories.isLoading && (stories.data?.length ?? 0) > 0 && (
        <p className="mt-5 text-[12px] text-faint">
          {t.discover.found(stories.data!.length)}
        </p>
      )}

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {stories.isLoading
          ? Array.from({ length: 9 }).map((_, i) => <StoryListCardSkeleton key={i} />)
          : (stories.data ?? []).map((s) => <StoryListCard key={s.id} story={s} />)}
      </div>

      {!stories.isLoading && (stories.data ?? []).length === 0 && (
        <div className="mt-12">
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
