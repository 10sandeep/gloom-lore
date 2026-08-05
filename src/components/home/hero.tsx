import { compactNumber } from "@/lib/format";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { heroImage } from "@/lib/covers";
import { Button } from "@/components/ui/button";
import { Atmosphere } from "@/components/atmosphere";

export function Hero({ stats }: { stats: { stories: number; writers: number; reads: number } }) {
  return (
    <section className="grain vignette relative flex min-h-[92vh] items-end overflow-hidden">
      <img
        src={heroImage}
        alt="A deserted, fog-covered railway platform lit by a single lamp at night"
        width={1920}
        height={1088}
        fetchPriority="high"
        className="absolute inset-0 size-full scale-105 object-cover opacity-60"
      />
      <div className="veil absolute inset-0" />
      <Atmosphere />

      <div className="relative mx-auto w-full max-w-7xl px-4 pt-32 pb-20 sm:px-6 sm:pb-28">
        <p className="eyebrow animate-rise">Stories from the other side</p>
        <h1 className="animate-rise mt-6 max-w-4xl font-display text-[clamp(3rem,10vw,7.5rem)] leading-[0.86] [animation-delay:120ms]">
          Stories That
          <br />
          Follow You
          <br />
          <span className="text-primary">After Dark.</span>
        </h1>
        <p className="animate-rise mt-8 max-w-xl text-[15px] leading-relaxed text-muted-foreground [animation-delay:260ms]">
          Read terrifying fiction, true encounters and forgotten legends — or share the story that
          still keeps you awake.
        </p>

        <div className="animate-rise mt-10 flex flex-wrap gap-3 [animation-delay:380ms]">
          <Button variant="hero" size="xl" asChild>
            <Link to="/discover">
              Start Reading <ArrowRight />
            </Link>
          </Button>
          <Button variant="veil" size="xl" asChild>
            <Link to="/write">Write Your Story</Link>
          </Button>
        </div>

        <dl className="animate-rise mt-14 flex flex-wrap gap-x-12 gap-y-5 border-t border-border pt-8 [animation-delay:500ms]">
          {[
            ["Stories", stats.stories],
            ["Writers", stats.writers],
            ["Reads", stats.reads],
          ].map(([label, value]) => (
            <div key={label as string}>
              <dd className="font-display text-3xl">{compactNumber(value as number)}</dd>
              <dt className="eyebrow mt-1 text-[10px]">{label as string}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
