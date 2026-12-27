import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { followCountsQuery, profileByUsernameQuery } from "@/lib/data";
import type { StoryRow } from "@/lib/data";
import { StoryCard } from "@/components/story-card";
import { FollowButton } from "@/components/follow-button";
import { EmptyState } from "@/components/empty-state";
import { compactNumber } from "@/lib/format";

export const Route = createFileRoute("/u/$username")({
  component: ProfilePage,
  head: ({ params }) => ({
    meta: [
      { title: `@${params.username} — Galpalipi` },
      { name: "description", content: `Stories and series published by @${params.username} on Galpalipi.` },
      { property: "og:title", content: `@${params.username} — Galpalipi` },
      { property: "og:description", content: `Horror stories by @${params.username}.` },
      { property: "og:type", content: "profile" },
      { property: "og:url", content: `/u/${params.username}` },
    ],
    links: [{ rel: "canonical", href: `/u/${params.username}` }],
  }),
});

function ProfilePage() {
  const { username } = useParams({ from: "/u/$username" });

  /* ── Target profile ── */
  const { data: profile } = useQuery(profileByUsernameQuery(username));

  /* ── Stories ── */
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

  /* ── Follow counts ── */
  const { data: counts } = useQuery(followCountsQuery(profile?.id ?? ""));

  if (!profile) {
    return <div className="mx-auto max-w-lg px-4 pt-40 pb-24 text-center text-faint">Loading…</div>;
  }

  const reads = stories.reduce((n, s) => n + s.view_count, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6">
      {/* ── Profile header ── */}
      <header className="grain relative overflow-hidden rounded-2xl border border-border bg-card p-8">
        <div className="flex flex-wrap items-center gap-5">
          {/* Avatar */}
          <div className="relative">
            <span className="grid size-20 place-items-center rounded-full bg-elevated font-display text-2xl font-bold ring-2 ring-border">
              {profile.display_name.slice(0, 2).toUpperCase()}
            </span>
            {profile.is_verified_writer && (
              <span className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full bg-gold ring-2 ring-card">
                <BadgeCheck className="size-4 text-white" />
              </span>
            )}
          </div>

          {/* Name */}
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-3xl leading-none">{profile.display_name}</h1>
            <p className="mt-1 text-xs text-faint">@{profile.username}</p>
          </div>

          {/* Follow button */}
          <FollowButton profileId={profile.id} username={profile.username} />
        </div>

        {/* Bio */}
        {profile.bio && (
          <p className="mt-6 max-w-2xl text-sm leading-relaxed text-muted-foreground">{profile.bio}</p>
        )}

        {/* Stats row */}
        <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4 border-t border-border pt-6">
          {[
            { label: "Stories",   value: stories.length },
            { label: "Total reads", value: reads },
            { label: "Followers", value: counts?.followers ?? 0 },
            { label: "Following", value: counts?.following ?? 0 },
          ].map(({ label, value }) => (
            <div key={label}>
              <dd className="font-display text-2xl">{compactNumber(value)}</dd>
              <dt className="eyebrow mt-1 text-[10px]">{label}</dt>
            </div>
          ))}
        </dl>
      </header>

      {/* ── Stories grid ── */}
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
