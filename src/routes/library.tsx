import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookMarked, History, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { bookmarksQuery, readingProgressQuery } from "@/lib/data";
import { useProfile } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { StoryCard } from "@/components/story-card";
import { Atmosphere, SectionHeader } from "@/components/atmosphere";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { coverFor } from "@/lib/covers";

export const Route = createFileRoute("/library")({
  component: LibraryPage,
  head: () => ({
    meta: [
      { title: "Your Library — Saved Horror Stories | Nocturne" },
      {
        name: "description",
        content: "Every story you saved and every tale you left half-read, waiting in the dark.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Your Library — Nocturne" },
      { property: "og:description", content: "Saved horror stories and unfinished reads." },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function LibraryPage() {
  const { data: profile, isLoading } = useProfile();
  const qc = useQueryClient();
  const saved = useQuery(bookmarksQuery(profile?.id));
  const progress = useQuery(readingProgressQuery(profile?.id));

  const remove = async (storyId: string) => {
    if (!profile?.id) return;
    await supabase.from("bookmarks").delete().eq("profile_id", profile.id).eq("story_id", storyId);
    toast("Removed from your library.");
    void qc.invalidateQueries({ queryKey: ["bookmarks", profile.id] });
  };

  if (!isLoading && !profile) {
    return (
      <div className="relative mx-auto max-w-lg px-4 pt-40 pb-32 text-center">
        <Atmosphere />
        <h1 className="font-display text-4xl eerie-text">Nothing here yet</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          Sign in to keep the stories that stayed with you.
        </p>
        <Button variant="hero" size="lg" className="mt-8" asChild>
          <Link to="/auth">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="relative">
      <Atmosphere />
      <div className="relative mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6">
        <SectionHeader
          eyebrow="Your collection"
          title="The library."
          subtitle="Saved stories and the ones you never finished."
        />

        <Tabs defaultValue="saved">
          <TabsList className="mb-8">
            <TabsTrigger value="saved">
              <BookMarked className="mr-2 size-3.5" /> Saved
            </TabsTrigger>
            <TabsTrigger value="reading">
              <History className="mr-2 size-3.5" /> Continue reading
            </TabsTrigger>
          </TabsList>

          <TabsContent value="saved">
            {saved.data?.length ? (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {saved.data.map((s) => (
                  <div key={s.id} className="relative">
                    <StoryCard story={s} />
                    <button
                      onClick={() => remove(s.id)}
                      aria-label={`Remove ${s.title}`}
                      className="glass absolute top-3 right-3 cursor-pointer rounded-full p-2 text-muted-foreground transition-colors hover:text-accent"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No saved stories"
                description="Bookmark a story and it will wait for you here."
                action={
                  <Button variant="veil" asChild>
                    <Link to="/discover">Find something</Link>
                  </Button>
                }
              />
            )}
          </TabsContent>

          <TabsContent value="reading">
            {progress.data?.length ? (
              <ul className="space-y-3">
                {progress.data.map((r) => (
                  <li key={r.story.id}>
                    <Link
                      to="/story/$slug"
                      params={{ slug: r.story.slug }}
                      className="ink-panel group flex items-center gap-4 overflow-hidden rounded-lg p-3 transition-colors hover:border-accent/40"
                    >
                      <img
                        src={coverFor(r.story.cover_key)}
                        alt={r.story.title}
                        loading="lazy"
                        className="size-16 shrink-0 rounded object-cover opacity-80"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-title text-lg">{r.story.title}</h3>
                        <p className="mt-0.5 text-xs text-faint">
                          Chapter {r.chapter_number} · {r.percent}% read
                        </p>
                        <Progress value={r.percent} className="mt-2 h-1" />
                      </div>
                      <span className="hidden text-[11px] tracking-[0.16em] text-muted-foreground uppercase sm:block">
                        Resume
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="Nothing half-read"
                description="Start a story — we'll remember where you stopped."
              />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
