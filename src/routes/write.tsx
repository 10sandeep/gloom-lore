import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Feather, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { categoriesQuery } from "@/lib/data";
import { useProfile } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Atmosphere } from "@/components/atmosphere";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/write")({
  component: WritePage,
  head: () => ({
    meta: [
      { title: "Write a Horror Story — Nocturne" },
      {
        name: "description",
        content:
          "Publish your own horror fiction or true paranormal encounter. Write chapter by chapter and terrify thousands of readers.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Write a Horror Story — Nocturne" },
      {
        property: "og:description",
        content: "Publish horror fiction and true encounters on Nocturne.",
      },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

type Chapter = { title: string; content: string };

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

const readingMinutes = (text: string) => Math.max(1, Math.round(text.trim().split(/\s+/).length / 220));

function WritePage() {
  const { data: profile, isLoading } = useProfile();
  const router = useRouter();
  const { data: categories = [] } = useQuery(categoriesQuery());

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [storyType, setStoryType] = useState<"fiction" | "true_experience">("fiction");
  const [location, setLocation] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [chapters, setChapters] = useState<Chapter[]>([{ title: "Chapter One", content: "" }]);
  const [saving, setSaving] = useState(false);

  const words = chapters.reduce((n, c) => n + c.content.trim().split(/\s+/).filter(Boolean).length, 0);

  const update = (i: number, patch: Partial<Chapter>) =>
    setChapters((cs) => cs.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));

  const submit = async (status: "draft" | "pending") => {
    if (!profile?.id) return;
    if (!title.trim() || !chapters[0]?.content.trim()) {
      toast("A title and at least one chapter are required.");
      return;
    }
    setSaving(true);
    const slug = `${slugify(title)}-${Math.random().toString(36).slice(2, 6)}`;
    const total = chapters.map((c) => c.content).join(" ");

    const { data: story, error } = await supabase
      .from("stories")
      .insert({
        slug,
        title: title.trim(),
        description: description.trim() || null,
        author_id: profile.id,
        category_id: categoryId || null,
        story_type: storyType,
        status,
        location: location.trim() || null,
        is_anonymous: anonymous,
        is_series: chapters.length > 1,
        reading_minutes: readingMinutes(total),
      })
      .select("id, slug")
      .maybeSingle();

    if (error || !story) {
      setSaving(false);
      toast(error?.message ?? "Could not save the story.");
      return;
    }

    const { error: chErr } = await supabase.from("chapters").insert(
      chapters.map((c, i) => ({
        story_id: story.id,
        chapter_number: i + 1,
        title: c.title.trim() || `Chapter ${i + 1}`,
        content: c.content.trim(),
        reading_minutes: readingMinutes(c.content),
      })),
    );
    setSaving(false);
    if (chErr) {
      toast(chErr.message);
      return;
    }
    toast(status === "draft" ? "Draft saved." : "Submitted for review.");
    void router.navigate({ to: "/dashboard" });
  };

  if (!isLoading && !profile) {
    return (
      <div className="relative mx-auto max-w-lg px-4 pt-40 pb-32 text-center">
        <Atmosphere />
        <h1 className="font-display text-4xl eerie-text">Tell us your story</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          You'll need an account before the dark can hear you.
        </p>
        <Button variant="hero" size="lg" className="mt-8" asChild>
          <Link to="/auth">Create an account</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="relative">
      <Atmosphere />
      <div className="relative mx-auto max-w-3xl px-4 pt-32 pb-24 sm:px-6">
        <p className="eyebrow mb-3">The writing desk</p>
        <h1 className="font-display text-4xl leading-none eerie-text sm:text-5xl">
          Write something
          <br />
          they'll regret reading.
        </h1>
        <hr className="blood-rule my-10" />

        <div className="space-y-6">
          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="The Last Train from Barog"
              className="mt-2 font-title text-lg"
            />
          </div>

          <div>
            <Label htmlFor="desc">Hook</Label>
            <Textarea
              id="desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={300}
              rows={3}
              placeholder="One or two lines that make them click."
              className="mt-2"
            />
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <Label>Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Type</Label>
              <Select
                value={storyType}
                onValueChange={(v) => setStoryType(v as typeof storyType)}
              >
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fiction">Fiction</SelectItem>
                  <SelectItem value="true_experience">True encounter</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <Label htmlFor="loc">Where did it happen?</Label>
              <Input
                id="loc"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Shimla, Himachal Pradesh"
                className="mt-2"
              />
            </div>
            <div className="flex items-end gap-3 pb-2">
              <Switch id="anon" checked={anonymous} onCheckedChange={setAnonymous} />
              <Label htmlFor="anon" className="text-muted-foreground">
                Publish anonymously
              </Label>
            </div>
          </div>

          <hr className="blood-rule" />

          {chapters.map((c, i) => (
            <div key={i} className="ink-panel rounded-lg p-4">
              <div className="mb-3 flex items-center gap-3">
                <Input
                  value={c.title}
                  onChange={(e) => update(i, { title: e.target.value })}
                  className="font-title"
                  placeholder={`Chapter ${i + 1}`}
                />
                {chapters.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Remove chapter"
                    onClick={() => setChapters((cs) => cs.filter((_, idx) => idx !== i))}
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
              <Textarea
                value={c.content}
                onChange={(e) => update(i, { content: e.target.value })}
                rows={14}
                placeholder="It started with a sound I couldn't explain…"
                className="prose-story resize-y bg-transparent text-base leading-relaxed"
                style={{ fontFamily: "var(--font-reading)" }}
              />
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <Button
              variant="outline"
              onClick={() =>
                setChapters((cs) => [...cs, { title: `Chapter ${cs.length + 1}`, content: "" }])
              }
            >
              <Plus /> Add chapter
            </Button>
            <p className="text-xs text-faint">
              {words} words · about {readingMinutes(chapters.map((c) => c.content).join(" "))} min
            </p>
          </div>

          <hr className="blood-rule" />

          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="veil" disabled={saving} onClick={() => submit("draft")}>
              Save draft
            </Button>
            <Button variant="hero" size="lg" disabled={saving} onClick={() => submit("pending")}>
              {saving ? <Loader2 className="animate-spin" /> : <Feather />} Submit for review
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
