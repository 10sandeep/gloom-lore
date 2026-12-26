import { useState, useEffect, useRef } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { categoriesQuery } from "@/lib/data";
import { useProfile } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { coverFor } from "@/lib/covers";
import { StoryLanguageSelect, type StoryLanguage } from "@/components/story-language-select";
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
import { Atmosphere } from "@/components/atmosphere";

export const Route = createFileRoute("/edit/$slug")({
  component: EditPage,
  head: () => ({ meta: [{ title: "Edit Story — Galpalipi" }] }),
});

type Chapter = { id?: string; title: string; content: string; chapter_number: number };

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

const readingMinutes = (text: string) =>
  Math.max(1, Math.round(text.trim().split(/\s+/).length / 220));

function EditPage() {
  const { slug } = Route.useParams();
  const { data: profile, isLoading: authLoading } = useProfile();
  const router = useRouter();
  const { data: categories = [] } = useQuery(categoriesQuery());

  const [storyId, setStoryId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [storyType, setStoryType] = useState<"fiction" | "true_experience">("fiction");
  const [language, setLanguage] = useState<StoryLanguage>("en");
  const [location, setLocation] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverKey, setCoverKey] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load existing story
  useEffect(() => {
    if (!slug) return;
    (async () => {
      const { data: story } = await supabase
        .from("stories")
        .select("id, title, description, category_id, story_type, language, location, is_anonymous, cover_key, status")
        .eq("slug", slug)
        .maybeSingle();

      if (!story) { toast("Story not found."); setLoading(false); return; }

      setStoryId(story.id);
      setTitle(story.title);
      setDescription(story.description ?? "");
      setCategoryId(story.category_id ?? "");
      setStoryType((story.story_type as "fiction" | "true_experience") ?? "fiction");
      setLanguage((story.language as StoryLanguage) ?? "en");
      setLocation(story.location ?? "");
      setAnonymous(story.is_anonymous ?? false);
      if (story.cover_key) {
        setCoverKey(story.cover_key);
        setCoverUrl(coverFor(story.cover_key));
      }

      const { data: chapterRows } = await supabase
        .from("chapters")
        .select("id, title, content, chapter_number")
        .eq("story_id", story.id)
        .order("chapter_number");

      setChapters(
        (chapterRows ?? []).map((c) => ({
          id: c.id,
          title: c.title ?? "",
          content: c.content ?? "",
          chapter_number: c.chapter_number,
        })),
      );
      setLoading(false);
    })();
  }, [slug]);

  const update = (i: number, patch: Partial<Chapter>) =>
    setChapters((cs) => cs.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));

  const uploadCover = async (file: File) => {
    if (!profile?.id) return;
    if (file.size > 8 * 1024 * 1024) { toast("Image must be under 8 MB."); return; }
    setUploading(true);
    const ext = file.name.split(".").pop();
    // Random name: a path containing the profile id would unmask anonymous authors
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("story-covers").upload(path, file);
    if (error) { toast("Upload failed: " + error.message); setUploading(false); return; }
    const { data } = supabase.storage.from("story-covers").getPublicUrl(path);
    setCoverUrl(data.publicUrl);
    setCoverKey(data.publicUrl);
    setUploading(false);
  };

  const submit = async (status: "draft" | "pending") => {
    if (!storyId || !profile?.id) return;
    if (!title.trim() || !chapters[0]?.content.trim()) {
      toast("A title and at least one chapter are required.");
      return;
    }
    setSaving(true);
    const total = chapters.map((c) => c.content).join(" ");

    const { error: storyErr } = await supabase
      .from("stories")
      .update({
        title: title.trim(),
        description: description.trim() || null,
        category_id: categoryId || null,
        story_type: storyType,
        language,
        status,
        location: location.trim() || null,
        is_anonymous: anonymous,
        is_series: chapters.length > 1,
        reading_minutes: readingMinutes(total),
        cover_key: coverKey,
      })
      .eq("id", storyId);

    if (storyErr) { toast(storyErr.message); setSaving(false); return; }

    // Upsert chapters
    const { error: chErr } = await supabase.from("chapters").upsert(
      chapters.map((c, i) => ({
        ...(c.id ? { id: c.id } : {}),
        story_id: storyId,
        chapter_number: i + 1,
        title: c.title.trim() || `Chapter ${i + 1}`,
        content: c.content.trim(),
        reading_minutes: readingMinutes(c.content),
      })),
      { onConflict: "id" },
    );

    setSaving(false);
    if (chErr) { toast(chErr.message); return; }
    toast(status === "draft" ? "Draft saved." : "Submitted for review!");
    void router.navigate({ to: "/dashboard" });
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-accent" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="relative mx-auto max-w-lg px-4 pt-40 pb-32 text-center">
        <Atmosphere />
        <h1 className="font-display text-4xl eerie-text">Sign in to edit</h1>
        <Button variant="hero" size="lg" className="mt-8" asChild>
          <Link to="/auth">Sign in</Link>
        </Button>
      </div>
    );
  }

  const words = chapters.reduce(
    (n, c) => n + c.content.trim().split(/\s+/).filter(Boolean).length,
    0,
  );

  return (
    <div className="mx-auto max-w-2xl px-4 pt-28 pb-24 sm:px-6">
      <div className="mb-8">
        <p className="eyebrow">Editing draft</p>
        <h1 className="mt-2 font-display text-4xl eerie-text">Revise your story</h1>
      </div>

      <div className="space-y-6">
        {/* Title */}
        <div>
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder="The Last Train from Barog"
            className="mt-2"
          />
        </div>

        {/* Hook */}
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

        {/* Cover image */}
        <div>
          <Label>Cover Image</Label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadCover(f); }}
          />
          {coverUrl ? (
            <div className="relative mt-2 overflow-hidden rounded-xl border border-border">
              <img src={coverUrl} alt="Cover preview" className="h-52 w-full object-cover" />
              <button
                type="button"
                onClick={() => { setCoverUrl(null); setCoverKey(null); }}
                className="absolute right-2 top-2 flex size-7 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
              >
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="mt-2 flex w-full cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card py-10 text-muted-foreground transition hover:border-accent/50 hover:bg-accent/5 hover:text-foreground disabled:opacity-50"
            >
              {uploading ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
              <span className="text-sm font-medium">
                {uploading ? "Uploading…" : "Click to upload a cover photo"}
              </span>
              <span className="text-xs text-faint">JPG, PNG or WebP · max 8 MB</span>
            </button>
          )}
        </div>

        {/* Category + Type */}
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <Label>Category</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="mt-2">
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Type</Label>
            <Select
              value={storyType}
              onValueChange={(v) => setStoryType(v as "fiction" | "true_experience")}
            >
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fiction">Fiction</SelectItem>
                <SelectItem value="true_experience">True experience</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <StoryLanguageSelect value={language} onChange={setLanguage} />

        {storyType === "true_experience" && (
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
            <div className="flex items-center gap-3 pt-7">
              <Switch id="anon" checked={anonymous} onCheckedChange={setAnonymous} />
              <Label htmlFor="anon">Publish anonymously</Label>
            </div>
          </div>
        )}

        <hr className="blood-rule" />

        {/* Chapters */}
        {chapters.map((c, i) => (
          <div key={i} className="ink-panel rounded-lg p-4">
            <div className="mb-4">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-faint">
                Chapter {i + 1} Title
              </p>
              <div className="flex items-center gap-3">
                <Input
                  value={c.title}
                  onChange={(e) => update(i, { title: e.target.value })}
                  className="font-title text-lg font-semibold"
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
              setChapters((cs) => [
                ...cs,
                { title: `Chapter ${cs.length + 1}`, content: "", chapter_number: cs.length + 1 },
              ])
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
            {saving ? <Loader2 className="animate-spin" /> : null}
            Save draft
          </Button>
          <Button variant="hero" disabled={saving} onClick={() => submit("pending")}>
            {saving ? <Loader2 className="animate-spin" /> : null}
            Submit for review
          </Button>
        </div>
      </div>
    </div>
  );
}
