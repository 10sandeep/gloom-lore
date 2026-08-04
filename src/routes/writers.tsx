import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck } from "lucide-react";
import { writersQuery } from "@/lib/data";
import { SectionHeader } from "@/components/atmosphere";

export const Route = createFileRoute("/writers")({
  component: Writers,
  head: () => ({
    meta: [
      { title: "Horror Writers — Nocturne" },
      { name: "description", content: "Meet the writers behind Nocturne's darkest stories." },
      { property: "og:title", content: "Voices From The Dark — Nocturne Writers" },
      { property: "og:description", content: "Trending, most-read and rising horror writers." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/writers" },
    ],
    links: [{ rel: "canonical", href: "/writers" }],
  }),
});

function Writers() {
  const { data = [] } = useQuery(writersQuery());
  return (
    <div className="mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6">
      <SectionHeader eyebrow="Voices from the dark" title="The people telling them." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((w) => (
          <Link
            key={w.id}
            to="/u/$username"
            params={{ username: w.username }}
            className="lift rounded-lg border border-border bg-card p-6"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-full bg-elevated font-display">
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
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{w.bio}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
