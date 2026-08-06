import { useEffect, useState } from "react";
import { compactNumber } from "@/lib/format";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Eye, Users } from "lucide-react";
import { heroImage } from "@/lib/covers";
import { Button } from "@/components/ui/button";
import { Atmosphere } from "@/components/atmosphere";
import { useT } from "@/hooks/use-language";

function CyclingWord() {
  const t = useT();
  const words = t.hero.cyclingWords;
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setIndex(0); // reset when language changes
  }, [words]);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIndex((i) => (i + 1) % words.length);
        setVisible(true);
      }, 350);
    }, 2200);
    return () => clearInterval(interval);
  }, [words]);

  return (
    <em
      className="not-italic text-primary inline-block transition-all duration-300"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(10px)",
      }}
    >
      {words[index]}.
    </em>
  );
}

export function Hero({ stats }: { stats: { stories: number; writers: number; reads: number } }) {
  const t = useT();
  return (
    <section className="relative flex min-h-screen items-end overflow-hidden bg-[oklch(0.970_0.011_85)]">
      {/* Hero illustration */}
      <img
        src={heroImage}
        alt="An open storybook with readers and characters from horror, mythology, folklore and adventure"
        width={1727}
        height={911}
        fetchPriority="high"
        className="absolute inset-0 size-full object-cover object-center opacity-90"
      />

      {/* Fade to page background at bottom so content blends seamlessly */}
      <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.970_0.011_85)] via-[oklch(0.970_0.011_85/55%)] to-transparent" />
      {/* Subtle left-side darkening so text is readable */}
      <div className="absolute inset-0 bg-gradient-to-r from-[oklch(0.970_0.011_85/80%)] via-[oklch(0.970_0.011_85/40%)] to-transparent" />

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-24 pt-36 sm:px-6 sm:pb-32">
        {/* Live indicator eyebrow */}
        <p className="eyebrow animate-rise inline-flex items-center gap-2.5 [animation-delay:0ms]">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75" />
            <span className="relative inline-flex size-1.5 rounded-full bg-accent" />
          </span>
          {t.hero.eyebrow}
        </p>

        {/* Main headline */}
        <h1
          className="animate-rise mt-6 max-w-3xl font-display leading-[1.35] text-foreground [animation-delay:120ms]"
          style={{ fontSize: "clamp(1.8rem,4.5vw,3.8rem)" }}
        >
          {t.hero.headline1}
          <br />
          {t.hero.headline2} <CyclingWord />
        </h1>

        <p className="animate-rise mt-8 max-w-lg text-[15px] leading-relaxed text-muted-foreground [animation-delay:260ms]">
          {t.hero.subtitle}
        </p>

        {/* CTAs */}
        <div className="animate-rise mt-10 flex flex-wrap gap-3 [animation-delay:380ms]">
          <Button variant="hero" size="xl" asChild>
            <Link to="/discover">
              {t.hero.startReading} <ArrowRight />
            </Link>
          </Button>
          <Button variant="outline" size="xl" asChild>
            <Link to="/write">{t.hero.writeStory}</Link>
          </Button>
        </div>

        {/* Stats */}
        <dl className="animate-rise mt-14 flex items-center gap-x-4 border-t border-border pt-8 [animation-delay:500ms] sm:gap-x-12">
          {[
            { label: t.hero.stories, value: stats.stories, Icon: BookOpen },
            { label: t.hero.writers, value: stats.writers, Icon: Users },
            { label: t.hero.reads,   value: stats.reads,   Icon: Eye },
          ].map(({ label, value, Icon }) => (
            <div key={label} className="flex items-center gap-2 sm:gap-3">
              <div className="grid size-8 shrink-0 place-items-center rounded-full bg-elevated ring-1 ring-border sm:size-9">
                <Icon className="size-3.5 text-accent sm:size-4" />
              </div>
              <div>
                <dd className="font-display text-lg font-semibold tabular-nums sm:text-2xl">
                  {compactNumber(value)}
                </dd>
                <dt className="eyebrow mt-0.5 text-[9px] sm:text-[10px]">
                  {label}
                </dt>
              </div>
            </div>
          ))}
        </dl>
      </div>

    </section>
  );
}
