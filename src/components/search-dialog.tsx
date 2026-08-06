import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [term, setTerm] = useState("");
  const navigate = useNavigate();

  const { data: results = [] } = useQuery({
    queryKey: ["search", term],
    enabled: term.trim().length > 1,
    queryFn: async () => {
      const like = `%${term.trim()}%`;
      const { data } = await supabase
        .from("stories")
        .select("slug, title, location, reading_minutes, categories:category_id ( name )")
        .eq("status", "published")
        .or(`title.ilike.${like},description.ilike.${like},location.ilike.${like}`)
        .limit(8);
      return data ?? [];
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[18%] max-w-xl translate-y-0 border-border bg-card p-0">
        <DialogTitle className="sr-only">Search Galpalipi</DialogTitle>
        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          <Search className="size-4 text-faint" />
          <input
            autoFocus
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search stories, writers, places…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-faint"
          />
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {term.trim().length < 2 ? (
            <p className="px-4 py-8 text-center text-sm text-faint">
              Try a place. “Bhubaneswar”, “Howrah”, “hostel”.
            </p>
          ) : results.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-faint">Nothing answered.</p>
          ) : (
            results.map((r) => (
              <button
                key={r.slug}
                onClick={() => {
                  onOpenChange(false);
                  setTerm("");
                  navigate({ to: "/story/$slug", params: { slug: r.slug } });
                }}
                className="flex w-full cursor-pointer flex-col items-start gap-1 rounded-md px-4 py-3 text-left transition-colors hover:bg-elevated"
              >
                <span className="text-sm">{r.title}</span>
                <span className="text-xs text-faint">
                  {(r.categories as { name: string } | null)?.name}
                  {r.location ? ` · ${r.location}` : ""} · {r.reading_minutes} min
                </span>
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
