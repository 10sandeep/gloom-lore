import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Users } from "lucide-react";
import { writersQuery, followCountsQuery } from "@/lib/data";
import { compactNumber } from "@/lib/format";
import { SectionHeader } from "@/components/atmosphere";
import { useT } from "@/hooks/use-language";
import { absoluteUrl } from "@/lib/seo";
import { loadOnServer } from "@/lib/ssr";

export const Route = createFileRoute("/writers")({
  component: Writers,
  loader: ({ context: { queryClient } }) =>
    loadOnServer(() =>
      Promise.all([
        queryClient.ensureQueryData(writersQuery()),
      ]),
    ),
  head: () => ({
    meta: [
      { title: "Horror Writers — Galpalipi" },
      { name: "description", content: "Meet the writers behind Galpalipi's darkest stories." },
      { property: "og:title", content: "Voices From The Dark — Galpalipi Writers" },
      { property: "og:description", content: "Trending, most-read and rising horror writers." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: absoluteUrl("/writers") },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/writers") }],
  }),
});

function WriterCard({ w }: { w: { id: string; username: string; display_name: string; is_verified_writer: boolean; bio: string | null } }) {
  const { data: counts } = useQuery(followCountsQuery(w.id));
  const t = useT();
  return (
    <Link
      to="/u/$username"
      params={{ username: w.username }}
      className="group lift rounded-xl border border-border bg-card p-6 transition-all duration-300 hover:border-accent/35 hover:shadow-xl hover:shadow-black/[0.06]"
    >
      <div className="flex items-center gap-3">
        <span className="relative grid size-12 shrink-0 place-items-center rounded-full bg-elevated font-display text-base font-semibold ring-2 ring-border transition-all duration-300 group-hover:ring-accent/40">
          {w.display_name.slice(0, 2).toUpperCase()}
          {w.is_verified_writer && (
            <span className="absolute -bottom-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-gold ring-2 ring-card">
              <BadgeCheck className="size-3 text-white" />
            </span>
          )}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{w.display_name}</p>
          <p className="text-[11px] text-faint">@{w.username}</p>
        </div>
      </div>

      <p className="mt-4 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{w.bio}</p>

      <div className="mt-4 flex items-center gap-1 text-[11px] text-faint">
        <Users className="size-3" />
        <span>{compactNumber(counts?.followers ?? 0)} {t.writers.followers}</span>
      </div>
    </Link>
  );
}

function Writers() {
  const { data = [] } = useQuery(writersQuery());
  const t = useT();
  return (
    <div className="mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6">
      <SectionHeader eyebrow={t.writers.eyebrow} title={t.writers.title} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((w) => (
          <WriterCard key={w.id} w={w} />
        ))}
      </div>
    </div>
  );
}
