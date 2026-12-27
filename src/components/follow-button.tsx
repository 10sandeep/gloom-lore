import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, UserCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { followProfile, isFollowingQuery, unfollowProfile } from "@/lib/data";
import { useAuth, useProfile } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

// Shared byline for anonymous stories (see the security_and_publishing_fixes migration)
export const ANONYMOUS_PROFILE_ID = "00000000-0000-4000-8000-000000000001";

export function FollowButton({
  profileId,
  username,
  size = "lg",
}: {
  profileId: string;
  username: string;
  size?: "sm" | "lg";
}) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data: me, isLoading: meLoading } = useProfile();
  const { data: isFollowing, isLoading: followLoading } = useQuery(
    isFollowingQuery(me?.id, profileId),
  );

  const { mutate: toggle, isPending } = useMutation({
    mutationFn: async (follow: boolean) => {
      if (!me?.id) throw new Error("We couldn't load your profile. Please refresh and try again.");
      if (follow) await followProfile(me.id, profileId);
      else await unfollowProfile(me.id, profileId);
    },
    onSuccess: (_data, follow) => {
      qc.setQueryData(isFollowingQuery(me?.id, profileId).queryKey, follow);
      toast(follow ? `Now following @${username} 🎉` : `Unfollowed @${username}`);
    },
    onError: (err: Error) => toast.error(err.message),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["is-following", me?.id, profileId] });
      // Refreshes the writer's follower count and the reader's own following count
      void qc.invalidateQueries({ queryKey: ["follow-counts"] });
      void qc.invalidateQueries({ queryKey: ["follow-stats"] });
    },
  });

  if (profileId === ANONYMOUS_PROFILE_ID || me?.id === profileId) return null;

  if (!user) {
    return (
      <Button variant="hero" size={size} className="shrink-0" asChild>
        <Link to="/auth" search={{ mode: "signin" }}>
          <UserPlus className="size-4" /> Follow
        </Link>
      </Button>
    );
  }

  const busy = isPending || meLoading || followLoading;

  return (
    <Button
      variant={isFollowing ? "outline" : "hero"}
      size={size}
      disabled={busy}
      aria-label={isFollowing ? `Unfollow @${username}` : `Follow @${username}`}
      onClick={() => toggle(!isFollowing)}
      className="group min-w-[120px] shrink-0"
    >
      {busy ? (
        <Loader2 className="size-4 animate-spin" />
      ) : isFollowing ? (
        <>
          <UserCheck className="size-4 text-green-600 group-hover:hidden" />
          <span className="group-hover:hidden">Following</span>
          <span className="hidden text-destructive group-hover:inline">Unfollow</span>
        </>
      ) : (
        <>
          <UserPlus className="size-4" /> Follow
        </>
      )}
    </Button>
  );
}
