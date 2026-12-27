import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BadgeCheck, Clock, Eye, Flame, Star } from "lucide-react";
import type { StoryRow } from "@/lib/data";
import { categoriesQuery, storiesQuery, writersQuery, type DiscoverFilters } from "@/lib/data";
import { useLanguage, useT } from "@/hooks/use-language";
import { Hero } from "@/components/home/hero";
import { CategoryGrid } from "@/components/home/category-grid";
import { EncounterCard } from "@/components/home/encounter-card";
import { StoryRail } from "@/components/story-rail";
import { StoryCard, StoryCardSkeleton } from "@/components/story-card";
import { Atmosphere, SectionHeader } from "@/components/atmosphere";
import { Button } from "@/components/ui/button";
import { ContinueReading } from "@/components/home/continue-reading";
import { coverFor } from "@/lib/covers";
import bannerImg from "@/assets/banner.png";
import { compactNumber } from "@/lib/format";
import { absoluteUrl } from "@/lib/seo";
import { loadOnServer } from "@/lib/ssr";

export const Route = createFileRoute("/")({
  component: Home,
  loader: ({ context: { queryClient } }) =>
    loadOnServer(() =>
      Promise.all([
        queryClient.ensureQueryData(storiesQuery({ language: "all", sort: "trending" }, 10)),
        queryClient.ensureQueryData(storiesQuery({ language: "all", sort: "newest" }, 8)),
        queryClient.ensureQueryData(storiesQuery({ language: "all", type: "true_experience" }, 3)),
        queryClient.ensureQueryData(categoriesQuery()),
        queryClient.ensureQueryData(writersQuery()),
      ]),
    ),
  head: () => ({
    meta: [
      { title: "Galpalipi — Horror Stories That Follow You After Dark" },
      {
        name: "description",
        content:
          "Read terrifying fiction, true paranormal encounters and forgotten Indian legends. Publish your own multi-chapter horror stories on Galpalipi.",
      },
      { property: "og:title", content: "Galpalipi — Stories That Follow You After Dark" },
      {
        property: "og:description",
        content: "Horror fiction, true encounters and forgotten legends — read and publish.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: absoluteUrl("/") },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/") }],
  }),
});

const COLLECTIONS = [
  "Odisha Folklore",
  "Bengal Ghost Stories",
  "Rajasthan Legends",
  "Himalayan Mysteries",
  "Village Stories",
  "Indian Urban Legends",
  "Tantric Tales",
  "Haunted India",
];

function FeaturedBanner({ story, rank }: { story: StoryRow; rank: number }) {
  return (
    <Link
      to="/story/$slug"
      params={{ slug: story.slug }}
      className="group horror-card grain relative mb-4 block aspect-[16/7] overflow-hidden rounded-3xl border border-white/10 bg-black shadow-2xl"
    >
      {/* Rank watermark */}
      <span className="pointer-events-none absolute left-6 top-6 z-10 select-none font-display text-[7rem] font-bold leading-none text-white/[0.055]">
        {String(rank).padStart(2, "0")}
      </span>

      {/* Top hairline */}
      <div className="absolute inset-x-0 top-0 z-20 h-0.5 bg-gradient-to-r from-transparent via-accent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />

      {/* Cover image */}
      <img
        src={coverFor(story.cover_key)}
        alt={story.title}
        loading="lazy"
        width={1440}
        height={630}
        className="absolute inset-0 size-full object-cover opacity-80 transition-all duration-[1.6s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 group-hover:opacity-90"
      />

      {/* Gradient overlays */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/40 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-accent/10 via-transparent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />

      {/* Content — left-aligned */}
      <div className="absolute inset-y-0 left-0 flex max-w-[55%] flex-col justify-end p-8 sm:p-12">
        {story.categories?.name && (
          <span className="mb-3 inline-flex w-fit items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-[9px] font-bold tracking-[0.22em] uppercase text-white/80 backdrop-blur-md">
            <Flame className="size-2.5 text-accent" />
            {story.categories.name}
            {story.story_type === "true_experience" && (
              <span className="text-accent">· True</span>
            )}
          </span>
        )}
        <h3 className="font-display text-3xl font-semibold leading-[0.9] text-white drop-shadow-sm sm:text-4xl md:text-5xl">
          {story.title}
        </h3>
        <p className="mt-2 text-sm text-white/55">
          by {story.profiles?.display_name ?? "Anonymous"}
        </p>
        <p className="mt-3 line-clamp-2 max-w-sm text-[13px] leading-relaxed text-white/50">
          {story.description}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-4 text-[11px] text-white/35">
          <span className="inline-flex items-center gap-1 font-semibold text-gold">
            <Star className="size-3 fill-current" /> {story.rating}
          </span>
          <span className="inline-flex items-center gap-1"><Clock className="size-3" /> {story.reading_minutes} min</span>
          <span className="inline-flex items-center gap-1"><Eye className="size-3" /> {compactNumber(story.view_count)}</span>
        </div>
        <div className="mt-5">
          <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-accent/90 px-5 py-2 text-[11px] font-bold tracking-[0.18em] uppercase text-white shadow-lg shadow-accent/20 transition-all duration-300 group-hover:bg-accent group-hover:shadow-accent/40">
            Read now <ArrowRight className="size-3" />
          </span>
        </div>
      </div>
    </Link>
  );
}

function Home() {
  const { lang } = useLanguage();
  const t = useT();
  const lf: DiscoverFilters = { language: lang as DiscoverFilters["language"] };
  const trending   = useQuery(storiesQuery({ ...lf, sort: "trending" }, 10));
  const newest     = useQuery(storiesQuery({ ...lf, sort: "newest" }, 8));
  const encounters = useQuery(storiesQuery({ ...lf, type: "true_experience" }, 3));
  const panchatra  = useQuery(storiesQuery({ ...lf, category: "panchatra" }, 8));
  const mythology  = useQuery(storiesQuery({ ...lf, category: "indian-mythology" }, 8));
  const categories = useQuery(categoriesQuery());
  const writers    = useQuery(writersQuery());

  const all = trending.data ?? [];
  const featured = all.find((s) => s.is_featured) ?? all[0];
  const series = all.filter((s) => s.is_series);
  const totalReads = all.reduce((n, s) => n + s.view_count, 0);

  return (
    <div>
      <Hero
        stats={{
          stories: all.length,
          writers: writers.data?.length ?? 0,
          reads: totalReads,
        }}
      />

      {/* ── TRENDING ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeader
          eyebrow={t.home.trendingEyebrow}
          title={t.home.trendingTitle}
          action={
            <Button variant="quiet" asChild>
              <Link to="/discover">
                All stories <ArrowRight className="size-3" />
              </Link>
            </Button>
          }
        />

        {/* ── #1 Trending — Full-width cinematic banner ── */}
        {trending.isLoading ? (
          <div className="mb-4 animate-pulse overflow-hidden rounded-3xl bg-elevated aspect-[16/7]" />
        ) : all[0] ? (
          <FeaturedBanner story={all[0]} rank={1} />
        ) : null}

        {/* ── Stories #2–5 in a 4-card grid ── */}
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {trending.isLoading
            ? Array.from({ length: 4 }).map((_, i) => <StoryCardSkeleton key={i} />)
            : all.slice(1, 5).map((s, i) => (
                <StoryCard key={s.id} story={s} rank={i + 2} />
              ))}
        </div>

        {/* ── Remaining stories rail (ranks 6+) ── */}
        {all.length > 5 && (
          <div className="mt-4">
            <StoryRail stories={all.slice(5)} loading={false} rankOffset={5} />
          </div>
        )}
      </section>

      <ContinueReading />

      {/* ── ENTER THE DARK ───────────────────────────────────── */}
      <section className="relative overflow-hidden border-y border-border bg-surface py-20 sm:py-24">
        <Atmosphere />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeader
            eyebrow={t.home.categoriesEyebrow}
            title={t.home.categoriesTitle}
            subtitle={t.home.categoriesSubtitle}
          />
          <CategoryGrid categories={categories.data ?? []} />
        </div>
      </section>

      {/* ── TRUE ENCOUNTERS ──────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeader
          eyebrow={t.home.trueEyebrow}
          title={t.home.trueTitle}
          subtitle={t.home.trueSubtitle}
          action={
            <Button variant="quiet" asChild>
              <Link to="/true-encounters">
                All encounters <ArrowRight className="size-3" />
              </Link>
            </Button>
          }
        />
        <div className="grid gap-4 md:grid-cols-3">
          {(encounters.data ?? []).map((s) => (
            <EncounterCard key={s.id} story={s} />
          ))}
        </div>
      </section>

      {/* ── EDITOR'S PICKS ───────────────────────────────────── */}
      <section className="relative mx-4 overflow-hidden rounded-3xl border border-border py-20 sm:mx-6 sm:py-24">
        {/* Banner image */}
        <img
          src={bannerImg}
          alt=""
          aria-hidden
          className="absolute inset-0 size-full object-cover object-center"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeader eyebrow={t.home.editorEyebrow} title={t.home.editorTitle} />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {newest.isLoading
              ? Array.from({ length: 4 }).map((_, i) => <StoryCardSkeleton key={i} />)
              : (newest.data ?? []).slice(0, 4).map((s, i) => (
                  <StoryCard key={s.id} story={s} rank={i + 1} />
                ))}
          </div>
        </div>
      </section>

      {/* ── INDIAN HORROR ────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeader
          eyebrow={t.home.indianEyebrow}
          title={t.home.indianTitle}
          subtitle={t.home.indianSubtitle}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {COLLECTIONS.map((name, i) => (
            <Link
              key={name}
              to="/discover"
              className="group relative overflow-hidden rounded-xl border border-border bg-card px-5 py-8 transition-all duration-300 hover:border-accent/40 hover:bg-elevated hover:shadow-xl hover:shadow-black/[0.06]"
            >
              {/* Number watermark */}
              <span className="pointer-events-none absolute right-3 top-1 select-none font-display text-[4.5rem] font-bold leading-none text-foreground/[0.04]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="relative font-display text-base leading-snug sm:text-lg">{name}</p>
              <ArrowRight className="mt-4 size-4 text-faint transition-all duration-500 group-hover:translate-x-1 group-hover:text-accent" />
            </Link>
          ))}
        </div>
      </section>

      {/* ── PANCHATRA TALES ──────────────────────────────────── */}
      {(panchatra.data?.length ?? 0) > 0 && (
        <section className="border-y border-border bg-surface py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeader
              eyebrow={t.home.panchatraEyebrow}
              title={t.home.panchatraTitle}
              subtitle={t.home.panchatraSubtitle}
              action={
                <Button variant="quiet" asChild>
                  <Link to="/discover">
                    {t.home.panchatraExplore} <ArrowRight className="size-3" />
                  </Link>
                </Button>
              }
            />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {(panchatra.data ?? []).slice(0, 4).map((s, i) => (
                <StoryCard key={s.id} story={s} rank={i + 1} />
              ))}
            </div>
            {(panchatra.data?.length ?? 0) > 4 && (
              <div className="mt-4">
                <StoryRail stories={(panchatra.data ?? []).slice(4)} loading={false} />
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── INDIAN MYTHOLOGY ─────────────────────────────────── */}
      {(mythology.data?.length ?? 0) > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeader
            eyebrow={t.home.mythEyebrow}
            title={t.home.mythTitle}
            subtitle={t.home.mythSubtitle}
            action={
              <Button variant="quiet" asChild>
                <Link to="/discover">
                  {t.home.mythExplore} <ArrowRight className="size-3" />
                </Link>
              </Button>
            }
          />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {(mythology.data ?? []).slice(0, 4).map((s, i) => (
              <StoryCard key={s.id} story={s} rank={i + 1} />
            ))}
          </div>
          {(mythology.data?.length ?? 0) > 4 && (
            <div className="mt-4">
              <StoryRail stories={(mythology.data ?? []).slice(4)} loading={false} />
            </div>
          )}
        </section>
      )}

      {/* ── POPULAR SERIES ───────────────────────────────────── */}
      {series.length > 0 && (
        <section className="border-y border-border bg-surface py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeader
              eyebrow={t.home.seriesEyebrow}
              title={t.home.seriesTitle}
              subtitle={t.home.seriesSubtitle}
            />
            <div className="grid gap-4 md:grid-cols-2">
              {series.map((s) => (
                <StoryCard key={s.id} story={s} size="wide" />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── WRITERS ──────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeader
          eyebrow={t.home.writersEyebrow}
          title={t.home.writersTitle}
          action={
            <Button variant="quiet" asChild>
              <Link to="/writers">
                All writers <ArrowRight className="size-3" />
              </Link>
            </Button>
          }
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(writers.data ?? []).slice(0, 4).map((w) => (
            <Link
              key={w.id}
              to="/u/$username"
              params={{ username: w.username }}
              className="group lift rounded-xl border border-border bg-card p-5 transition-all duration-300 hover:border-accent/35 hover:shadow-xl hover:shadow-black/[0.06]"
            >
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-elevated font-display text-sm font-semibold ring-2 ring-border transition-all duration-300 group-hover:ring-accent/40">
                  {w.display_name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1 truncate text-sm font-semibold">
                    {w.display_name}
                    {w.is_verified_writer && <BadgeCheck className="size-3.5 shrink-0 text-gold" />}
                  </p>
                  <p className="text-[11px] text-faint">@{w.username}</p>
                </div>
              </div>
              <p className="mt-4 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                {w.bio}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* ── TONIGHT'S STORY ──────────────────────────────────── */}
      {featured && (
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 sm:pb-24">
          <SectionHeader eyebrow={t.home.tonightEyebrow} title={t.home.tonightTitle} />
          <Link
            to="/story/$slug"
            params={{ slug: featured.slug }}
            className="group horror-card relative block aspect-[16/9] overflow-hidden rounded-3xl border border-white/10 bg-black md:aspect-[21/9]"
          >
            <img
              src={coverFor(featured.cover_key)}
              alt={featured.title}
              loading="lazy"
              width={1440}
              height={640}
              className="absolute inset-0 size-full object-cover opacity-80 transition-all duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 group-hover:opacity-95"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/30 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-accent/14 via-transparent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
            {/* Crimson top hairline */}
            <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-accent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
              <p className="eyebrow inline-flex items-center gap-2 text-white/55">
                <Flame className="size-3 text-accent" /> {featured.categories?.name}
              </p>
              <h3 className="mt-3 max-w-2xl font-display text-3xl leading-none text-white sm:text-5xl md:text-6xl">
                {featured.title}
              </h3>
              <p className="mt-4 max-w-lg text-sm text-white/60">{featured.description}</p>
              <div className="mt-6 flex items-center gap-6 text-[11px] text-white/35 uppercase tracking-[0.2em]">
                <span>{featured.reading_minutes} min read</span>
                <span className="h-px w-4 bg-white/20" />
                <span>{compactNumber(featured.view_count)} reads</span>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* ── CTA + NEWSLETTER ─────────────────────────────────── */}
      <section className="relative overflow-hidden border-t border-border bg-surface py-24">
        <Atmosphere />
        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          <p className="eyebrow">{t.home.yourTurn}</p>
          <h2 className="mt-5 font-display text-4xl leading-none sm:text-6xl">
            Some stories aren't fiction.
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-sm text-muted-foreground">
            If something happened to you that you've never been able to explain, write it down here.
            Publish under your name — or under none at all.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button variant="hero" size="lg" asChild>
              <Link to="/write">Tell us what happened</Link>
            </Button>
            <Button variant="veil" size="lg" asChild>
              <Link to="/write">Publish fiction</Link>
            </Button>
          </div>

          <form
            className="mx-auto mt-16 flex max-w-md flex-col gap-2 border-t border-border pt-10 sm:flex-row"
            onSubmit={(e) => e.preventDefault()}
          >
            <label htmlFor="newsletter" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter"
              type="email"
              placeholder="your@email.com"
              className="h-11 flex-1 rounded-md border border-border bg-card px-4 text-sm outline-none placeholder:text-faint focus:border-accent/50"
            />
            <Button variant="veil" size="lg" type="submit">
              One story a week
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}
