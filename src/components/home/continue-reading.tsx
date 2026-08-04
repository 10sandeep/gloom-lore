import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-auth";
import { coverFor } from "@/lib/covers";
import { SectionHeader } from "@/components/atmosphere";
import { Button } from "@/components/ui/button";

export function ContinueReading() {
  const { data: profile } = useProfile();

  const { data: items = [] } = useQuery({
    queryKey: ["continue", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("reading_progress")
        .select(
          "chapter_number, percent, updated_at, stories:story_id ( slug, title, cover_key, is_series )",
        )
        .eq("profile_id", profile!.id)
        .order("updated_at", { ascending: false })
        .limit(3);
      return data ?? [];
    },
  });

  if (!profile || items.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <SectionHeader eyebrow="Continue where you left off" title="You weren't finished." />
      <div className="grid gap-4 md:grid-cols-3">
        {items.map((it) => {
          const s = it.stories as unknown as {
            slug: string;
            title: string;
            cover_key: string | null;
          };
          if (!s) return null;
          return (
            <div
              key={s.slug}
              className="grain flex gap-4 overflow-hidden rounded-lg border border-border bg-card p-4"
            >
              <img
                src={coverFor(s.cover_key)}
                alt=""
                loading="lazy"
                width={1024}
                height={1280}
                className="h-28 w-20 shrink-0 rounded object-cover opacity-80"
              />
              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div>
                  <h3 className="truncate font-display text-lg">{s.title}</h3>
                  <p className="mt-1 text-[11px] text-faint">Chapter {it.chapter_number}</p>
                </div>
                <div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-elevated">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${it.percent}%` }}
                    />
                  </div>
                  <Button variant="quiet" size="sm" className="mt-2" asChild>
                    <Link to="/story/$slug" params={{ slug: s.slug }}>
                      Continue reading <ArrowRight className="size-3" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
