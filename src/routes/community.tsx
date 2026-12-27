import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, MessageSquare, Users } from "lucide-react";
import { recentCommentsQuery, storiesQuery, writersQuery } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { Atmosphere, SectionHeader } from "@/components/atmosphere";
import { StoryCard } from "@/components/story-card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { absoluteUrl } from "@/lib/seo";
import { loadOnServer } from "@/lib/ssr";

export const Route = createFileRoute("/community")({
  component: CommunityPage,
  loader: ({ context: { queryClient } }) =>
    loadOnServer(() =>
      Promise.all([
        queryClient.ensureQueryData(recentCommentsQuery(14)),
        queryClient.ensureQueryData(writersQuery()),
        queryClient.ensureQueryData(storiesQuery({ sort: "trending" }, 4)),
      ]),
    ),
  head: () => ({
    meta: [
      { title: "Community — Readers of the Dark | Galpalipi" },
      {
        name: "description",
        content:
          "See what readers are whispering about tonight: the newest comments, active writers and the stories keeping everyone awake.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Community — Galpalipi" },
      {
        property: "og:description",
        content: "Live discussion from readers of horror fiction and true encounters.",
      },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/community") }],
  }),
});

function CommunityPage() {
  const comments = useQuery(recentCommentsQuery(14));
  const writers = useQuery(writersQuery());
  const hot = useQuery(storiesQuery({ sort: "trending" }, 4));

  return (
    <div className="relative">
      <Atmosphere />
      <div className="relative mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6">
        <SectionHeader
          eyebrow="Around the fire"
          title="Everyone's still awake."
          subtitle="The last things readers said before they closed the tab."
          action={
            <Button variant="veil" asChild>
              <Link to="/discover">Join in</Link>
            </Button>
          }
        />

        <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <h2 className="eyebrow mb-5 inline-flex items-center gap-2">
              <MessageSquare className="size-3" /> Latest whispers
            </h2>
            <ul className="space-y-3">
              {(comments.data ?? []).map((c) => {
                const author = c.profiles as unknown as {
                  username: string;
                  display_name: string;
                  is_verified_writer: boolean;
                } | null;
                const story = c.stories as unknown as { slug: string; title: string } | null;
                return (
                  <li key={c.id} className="ink-panel rounded-lg p-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Avatar className="size-6 border border-border">
                        <AvatarFallback className="bg-elevated text-[10px]">
                          {(author?.display_name ?? "R").slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-foreground">{author?.display_name ?? "Reader"}</span>
                      {author?.is_verified_writer && <BadgeCheck className="size-3.5 text-gold" />}
                      <span className="text-faint">· {timeAgo(c.created_at)}</span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed">{c.body}</p>
                    {story && (
                      <Link
                        to="/story/$slug"
                        params={{ slug: story.slug }}
                        className="mt-3 inline-block text-[11px] tracking-[0.16em] text-accent uppercase"
                      >
                        on “{story.title}”
                      </Link>
                    )}
                  </li>
                );
              })}
              {comments.data?.length === 0 && (
                <li className="text-sm text-faint">Nobody has spoken yet tonight.</li>
              )}
            </ul>
          </div>

          <aside className="space-y-10">
            <div>
              <h2 className="eyebrow mb-5 inline-flex items-center gap-2">
                <Users className="size-3" /> Voices to follow
              </h2>
              <ul className="space-y-2">
                {(writers.data ?? []).slice(0, 8).map((w) => (
                  <li key={w.id}>
                    <Link
                      to="/u/$username"
                      params={{ username: w.username }}
                      className="ink-panel flex items-center gap-3 rounded-lg p-3 transition-colors hover:border-accent/40"
                    >
                      <Avatar className="size-9 border border-border">
                        <AvatarFallback className="bg-elevated text-xs">
                          {w.display_name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-sm">
                          {w.display_name}
                          {w.is_verified_writer && <BadgeCheck className="size-3.5 text-gold" />}
                        </p>
                        <p className="truncate text-xs text-faint">@{w.username}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="eyebrow mb-5">Most read tonight</h2>
              <div className="grid grid-cols-2 gap-3">
                {(hot.data ?? []).map((s) => (
                  <StoryCard key={s.id} story={s} />
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
