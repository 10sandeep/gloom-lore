import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { storiesQuery } from "@/lib/data";
import { EncounterCard } from "@/components/home/encounter-card";
import { SectionHeader } from "@/components/atmosphere";
import { EmptyState } from "@/components/empty-state";
import { absoluteUrl } from "@/lib/seo";
import { loadOnServer } from "@/lib/ssr";

export const Route = createFileRoute("/true-encounters")({
  component: TrueEncounters,
  loader: ({ context: { queryClient } }) =>
    loadOnServer(() =>
      Promise.all([
        queryClient.ensureQueryData(storiesQuery({ type: "true_experience" }, 36)),
      ]),
    ),
  head: () => ({
    meta: [
      { title: "True Paranormal Encounters — Galpalipi" },
      {
        name: "description",
        content: "Real, first-hand paranormal experiences submitted by readers across India.",
      },
      { property: "og:title", content: "True Paranormal Encounters — Galpalipi" },
      { property: "og:description", content: "They swear it really happened." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: absoluteUrl("/true-encounters") },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/true-encounters") }],
  }),
});

function TrueEncounters() {
  const { data = [], isLoading } = useQuery(storiesQuery({ type: "true_experience" }, 36));

  return (
    <div className="mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6">
      <SectionHeader
        eyebrow="True encounters"
        title="They swear it really happened."
        subtitle="Personal accounts, submitted by readers. Verified where we could verify."
      />
      {!isLoading && data.length === 0 ? (
        <EmptyState
          title="No encounters logged."
          line="Nothing has been reported yet. If something happened to you, be the first."
          ctaLabel="Tell us what happened"
          ctaTo="/submit"
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.map((s) => (
            <EncounterCard key={s.id} story={s} />
          ))}
        </div>
      )}
    </div>
  );
}
