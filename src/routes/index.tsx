import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BadgeCheck, Flame } from "lucide-react";
import { categoriesQuery, storiesQuery, writersQuery } from "@/lib/data";
import { Hero } from "@/components/home/hero";
import { CategoryGrid } from "@/components/home/category-grid";
import { EncounterCard } from "@/components/home/encounter-card";
import { StoryRail } from "@/components/story-rail";
import { StoryCard, StoryCardSkeleton } from "@/components/story-card";
import { Atmosphere, SectionHeader } from "@/components/atmosphere";
import { Button } from "@/components/ui/button";
import { ContinueReading } from "@/components/home/continue-reading";
import { coverFor } from "@/lib/covers";
import { compactNumber } from "@/lib/format";

export const Route = createFileRoute("/")({
  component: Home,
  head: () => ({
    meta: [
      { title: "Nocturne — Horror Stories That Follow You After Dark" },
      {
        name: "description",
        content:
          "Read terrifying fiction, true paranormal encounters and forgotten Indian legends. Publish your own multi-chapter horror stories on Nocturne.",
      },
      { property: "og:title", content: "Nocturne — Stories That Follow You After Dark" },
      {
        property: "og:description",
        content: "Horror fiction, true encounters and forgotten legends — read and publish.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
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

function Home() {
  const trending = useQuery(storiesQuery({ sort: "trending" }, 10));
  const newest = useQuery(storiesQuery({ sort: "newest" }, 8));
  const encounters = useQuery(storiesQuery({ type: "true_experience" }, 3));
  const categories = useQuery(categoriesQuery());
  const writers = useQuery(writersQuery());

  const all = trending.data ?? [];
  const featured = all.find((s) => s.is_featured) ?? all[0];
  const series = all.filter((s) => s.is_series);
  const totalReads = all.reduce((n, s) => n + s.view_count, 0);

  return (
    <>
      <Hero
        stats={{
          stories: all.length,
          writers: writers.data?.length ?? 0,
          reads: totalReads,
        }}
      />

      {/* TRENDING TONIGHT */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeader
          eyebrow="Trending tonight"
          title="Stories readers can't put down."
          action={
            <Button variant="quiet" asChild>
              <Link to="/discover">
                All stories <ArrowRight className="size-3" />
              </Link>
            </Button>
          }
        />
        <StoryRail stories={all} loading={trending.isLoading} />
      </section>

      <ContinueReading />

      {/* ENTER THE DARK */}
      <section className="relative overflow-hidden border-y border-border bg-surface py-20 sm:py-24">
        <Atmosphere />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeader
            eyebrow="Enter the dark"
            title="Choose your fear."
            subtitle="Twelve doors. None of them lock from the inside."
          />
          <CategoryGrid categories={categories.data ?? []} />
        </div>
      </section>

      {/* TRUE ENCOUNTERS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeader
          eyebrow="True encounters"
          title="They swear it really happened."
          subtitle="Real experiences submitted by readers. Read them, or add your own."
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

      {/* EDITOR'S PICKS */}
      <section className="border-y border-border bg-surface py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeader eyebrow="Editor's picks" title="Chosen carefully. Read slowly." />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {newest.isLoading
              ? Array.from({ length: 4 }).map((_, i) => <StoryCardSkeleton key={i} />)
              : (newest.data ?? []).slice(0, 4).map((s) => <StoryCard key={s.id} story={s} />)}
          </div>
        </div>
      </section>

      {/* INDIAN HORROR */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeader
          eyebrow="Indian horror"
          title="Darkness has many names."
          subtitle="Regional collections, told by the people who grew up inside them."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {COLLECTIONS.map((name) => (
            <Link
              key={name}
              to="/discover"
              className="group relative overflow-hidden rounded-lg border border-border bg-card px-5 py-7 transition-colors hover:border-accent/40"
            >
              <span className="font-display text-lg leading-tight">{name}</span>
              <ArrowRight className="mt-3 size-4 text-faint transition-transform duration-500 group-hover:translate-x-1 group-hover:text-accent" />
            </Link>
          ))}
        </div>
      </section>

      {/* POPULAR SERIES */}
      {series.length > 0 && (
        <section className="border-y border-border bg-surface py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeader
              eyebrow="Popular series"
              title="Longer nights."
              subtitle="Multi-chapter stories worth committing to."
            />
            <div className="grid gap-4 md:grid-cols-2">
              {series.map((s) => (
                <StoryCard key={s.id} story={s} size="wide" />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* WRITERS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeader
          eyebrow="Voices from the dark"
          title="The people telling them."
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
              className="lift rounded-lg border border-border bg-card p-5"
            >
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-elevated font-display text-sm">
                  {w.display_name.slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <p className="flex items-center gap-1 text-sm">
                    {w.display_name}
                    {w.is_verified_writer && <BadgeCheck className="size-3.5 text-gold" />}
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

      {/* TONIGHT'S STORY */}
      {featured && (
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 sm:pb-24">
          <SectionHeader eyebrow="Tonight's story" title="One story. Read it in the dark." />
          <Link
            to="/story/$slug"
            params={{ slug: featured.slug }}
            className="group grain vignette relative block aspect-[16/9] overflow-hidden rounded-lg border border-border md:aspect-[21/9]"
          >
            <img
              src={coverFor(featured.cover_key)}
              alt={featured.title}
              loading="lazy"
              width={1024}
              height={1280}
              className="absolute inset-0 size-full object-cover opacity-60 transition-transform duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
            />
            <div className="veil absolute inset-0" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
              <p className="eyebrow inline-flex items-center gap-2">
                <Flame className="size-3 text-accent" /> {featured.categories?.name}
              </p>
              <h3 className="mt-3 max-w-2xl font-display text-3xl leading-none sm:text-5xl">
                {featured.title}
              </h3>
              <p className="mt-4 max-w-lg text-sm text-muted-foreground">{featured.description}</p>
              <p className="mt-5 text-[11px] tracking-[0.2em] text-faint uppercase">
                {featured.reading_minutes} min · {compactNumber(featured.view_count)} reads
              </p>
            </div>
          </Link>
        </section>
      )}

      {/* SUBMIT CTA + NEWSLETTER */}
      <section className="relative overflow-hidden border-t border-border bg-surface py-24">
        <Atmosphere />
        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          <p className="eyebrow">Your turn</p>
          <h2 className="mt-5 font-display text-4xl leading-none sm:text-6xl">
            Some stories aren't fiction.
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-sm text-muted-foreground">
            If something happened to you that you've never been able to explain, write it down here.
            Publish under your name — or under none at all.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button variant="hero" size="lg" asChild>
              <Link to="/submit">Tell us what happened</Link>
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
    </>
  );
}
