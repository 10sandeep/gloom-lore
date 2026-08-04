import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { profileByUsernameQuery } from "@/lib/data";
import { StoryCard } from "@/components/story-card";
import type { StoryRow } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";

export const Route = createFileRoute("/u/$username")({
  component: ProfilePage,
  head: ({ params }) => ({
    meta: [
      { title: `@${params.username} — Nocturne` },
      { name: "description", content: `Stories and series published by @${params.username} on Nocturne.` },
      { property: "og:title", content: `@${params.username} — Nocturne` },
      { property: "og:description", content: `Horror stories by @${params.username}.` },
      { property: "og:type", content: "profile" },
      { property: "og:url", content: `/u/${params.username}` },
    ],
    links: [{ rel: "canonical", href: `/u/${params.username}` }],
  }),
});

function ProfilePage() {
  const { username } = useParams({ from: "/u/$username" });
  const { data: profile } = useQuery(profileByUsernameQuery(username));

  const { data: stories = [] } = useQuery({
    queryKey: ["author-stories", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("stories")
        .select(
          "id, slug, title, description, cover_key, status, story_type, location, reading_minutes, view_count, rating, is_featured, is_series, is_verified, is_anonymous, published_at, created_at, author_id, category_id, profiles:author_id ( id, username, display_name, avatar_url, is_verified_writer ), categories:category_id ( slug, name )",
        )
        .eq("author_id", profile!.id)
        .eq("status", "published")
        .order("published_at", { ascending: false });
      return (data ?? []) as unknown as StoryRow[];
    },
  });

  if (!profile) {
    return <div className="mx-auto max-w-lg px-4 pt-40 pb-24 text-center text-faint">Loading…</div>;
  }

  const reads = stories.reduce((n, s) => n + s.view_count, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6">
      <header className="grain relative overflow-hidden rounded-lg border border-border bg-card p-8">
        <div className="flex flex-wrap items-center gap-5">
          <span className="grid size-16 place-items-center rounded-full bg-elevated font-display text-xl">
            {profile.display_name.slice(0, 2).toUpperCase()}
          </span>
          <div className="flex-1">
            <h1 className="flex items-center gap-2 font-display text-3xl">
              {profile.display_name}
              {profile.is_verified_writer && <BadgeCheck className="size-5 text-gold" />}
            </h1>
            <p className="text-xs text-faint">@{profile.username}</p>
          </div>
          <Button variant="hero" size="lg">
            Follow
          </Button>
        </div>
        {profile.bio && <p className="mt-6 max-w-2xl text-sm text-muted-foreground">{profile.bio}</p>}
        <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4 border-t border-border pt-6">
          {[
            ["Stories", stories.length],
            ["Total reads", reads],
          ].map(([l, v]) => (
            <div key={l as string}>
              <dd className="font-display text-2xl">{v as number}</dd>
              <dt className="eyebrow mt-1 text-[10px]">{l as string}</dt>
            </div>
          ))}
        </dl>
      </header>

      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stories.map((s) => (
          <StoryCard key={s.id} story={s} />
        ))}
      </div>
      {stories.length === 0 && (
        <div className="mt-10">
          <EmptyState title="Nothing published… yet." line="This writer hasn't released a story." />
        </div>
      )}
    </div>
  );
}
