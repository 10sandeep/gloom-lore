import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, CheckCheck } from "lucide-react";
import { notificationsQuery } from "@/lib/data";
import { useProfile } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { timeAgo } from "@/lib/format";
import { Atmosphere, SectionHeader } from "@/components/atmosphere";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { NOINDEX } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notifications")({
  component: NotificationsPage,
  head: () => ({
    meta: [ NOINDEX,
      { title: "Notifications — Galpalipi" },
      {
        name: "description",
        content: "Replies, follows and reactions on the horror stories you read and write.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Notifications — Galpalipi" },
      { property: "og:description", content: "Your activity on Galpalipi." },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function NotificationsPage() {
  const { data: profile, isLoading } = useProfile();
  const qc = useQueryClient();
  const { data = [] } = useQuery(notificationsQuery(profile?.id));

  const markAll = async () => {
    if (!profile?.id) return;
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("profile_id", profile.id)
      .eq("is_read", false);
    void qc.invalidateQueries({ queryKey: ["notifications", profile.id] });
  };

  if (!isLoading && !profile) {
    return (
      <div className="relative mx-auto max-w-lg px-4 pt-40 pb-32 text-center">
        <Atmosphere />
        <h1 className="font-display text-4xl eerie-text">Silence</h1>
        <p className="mt-4 text-sm text-muted-foreground">Sign in to hear who's calling.</p>
        <Button variant="hero" size="lg" className="mt-8" asChild>
          <Link to="/auth">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="relative">
      <Atmosphere />
      <div className="relative mx-auto max-w-3xl px-4 pt-32 pb-24 sm:px-6">
        <SectionHeader
          eyebrow="Activity"
          title="Someone noticed you."
          action={
            data.some((n) => !n.is_read) ? (
              <Button variant="quiet" onClick={markAll}>
                <CheckCheck className="size-3" /> Mark all read
              </Button>
            ) : undefined
          }
        />

        {data.length ? (
          <ul className="space-y-2">
            {data.map((n) => (
              <li
                key={n.id}
                className={cn(
                  "ink-panel rounded-lg p-4",
                  !n.is_read && "border-accent/40",
                )}
              >
                <div className="flex items-start gap-3">
                  <BellRing
                    className={cn("mt-0.5 size-4", n.is_read ? "text-faint" : "text-accent")}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-title text-base">{n.title}</p>
                    {n.body && (
                      <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
                    )}
                    <p className="mt-2 text-[11px] text-faint">{timeAgo(n.created_at)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="Nothing yet"
            line="Publish or comment and the dark will answer."
            ctaLabel="Discover stories"
            ctaTo="/discover"
          />
        )}
      </div>
    </div>
  );
}
