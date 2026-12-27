import { useState, useEffect, useRef, useCallback } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Feather, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { categoriesQuery, type StoryType } from "@/lib/data";
import { useProfile } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Atmosphere } from "@/components/atmosphere";
import { StoryLanguageSelect, type StoryLanguage } from "@/components/story-language-select";
import { StoryTypeSelect } from "@/components/story-type-select";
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
  validateSearch: (s: Record<string, unknown>): { type?: "blog" } =>
    s["type"] === "blog" ? { type: "blog" } : {},
  head: () => ({
    meta: [
      { title: "Write a Horror Story — Galpalipi" },
      {
        name: "description",
        content:
          "Publish your own horror fiction or true paranormal encounter. Write chapter by chapter and terrify thousands of readers.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Write a Horror Story — Galpalipi" },
      {
        property: "og:description",
        content: "Publish horror fiction and true encounters on Galpalipi.",
      },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

type Chapter = { title: string; content: string };

const HORROR_SUGGESTIONS = [
  "The silence was too complete — the kind that means everything listening has stopped breathing.",
  "I could feel it watching from somewhere I couldn't name.",
  "The temperature dropped the moment I opened the door.",
  "Something moved in my peripheral vision. When I turned, there was nothing.",
  "The smell hit me first — old copper and something sweeter underneath.",
  "I told myself it was just the house settling. I knew it wasn't.",
  "She looked at me like she was seeing someone standing directly behind me.",
  "The door was locked. The lock was on the inside. So was the key.",
  "I checked behind me. Once. Twice. By the third time, I stopped.",
  "Whatever had left those footprints had never been human.",
  "The photograph was taken yesterday. The timestamp said fifteen years ago.",
  "It knew things it shouldn't have known — things I'd never told anyone.",
  "I recognised the voice. That was the worst part — I recognised it.",
  "There were seven of us when we started. By morning, there were four.",
  "The mirror showed the room as it should have been — empty.",
  "She was standing in the same spot when I came back six hours later.",
  "I heard my name in the static. Clear as a phone call.",
  "The handwriting was mine. I had never written that letter.",
  "Every clock in the house had stopped at the same time.",
  "My flashlight caught something at the edge of the beam — and then it was gone.",
  "I heard it breathing on the other side of the wall.",
  "The footsteps stopped directly outside the door and didn't start again.",
  "There was a second shadow on the wall that didn't belong to anyone in the room.",
  "I pressed my ear to the wood. Something pressed back.",
  "The dog refused to enter that hallway. After that night, I understood why.",
  "I found the door open. I had watched it close.",
  "It wasn't the darkness that frightened me. It was what moved inside it.",
  "The child's laughter echoed down the corridor, but we hadn't brought any children.",
  "I should have run the moment the lights went out. Instead, I listened.",
  "The map showed a village that no longer existed — or so we thought.",
];

function pickSuggestions(content: string, count = 3): string[] {
  const seed = content.trim().length;
  const out: string[] = [];
  const used = new Set<number>();
  for (let i = 0; out.length < count && i < HORROR_SUGGESTIONS.length * 2; i++) {
    const idx = (seed * 3 + i * 11) % HORROR_SUGGESTIONS.length;
    if (!used.has(idx)) { used.add(idx); out.push(HORROR_SUGGESTIONS[idx]); }
  }
  return out;
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

const readingMinutes = (text: string) => Math.max(1, Math.round(text.trim().split(/\s+/).length / 220));

function WritePage() {
  const { type: initialType } = Route.useSearch();
  const { data: profile, isLoading } = useProfile();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: categories = [] } = useQuery(categoriesQuery());

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [storyType, setStoryType] = useState<StoryType>(initialType ?? "fiction");
  const isBlog = storyType === "blog";
  const [language, setLanguage] = useState<StoryLanguage>("en");
  const [location, setLocation] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [chapters, setChapters] = useState<Chapter[]>([{ title: "Chapter One", content: "" }]);
  const [saving, setSaving] = useState(false);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverKey, setCoverKey] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [focusedChapter, setFocusedChapter] = useState<number | null>(null);
  const [visibleSuggestions, setVisibleSuggestions] = useState<string[]>([]);
  const suggestionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-save state
  const [autoSaveId, setAutoSaveId] = useState<string | null>(null);
  const [autoSaveSlug, setAutoSaveSlug] = useState<string | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Keep a ref with the latest values to avoid stale closures in the debounced callback
  const latestRef = useRef({ title, description, chapters, categoryId, storyType, language, location, anonymous, coverKey, autoSaveId, autoSaveSlug });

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

  // Keep latestRef in sync so auto-save reads fresh values
  useEffect(() => {
    latestRef.current = { title, description, chapters, categoryId, storyType, language, location, anonymous, coverKey, autoSaveId, autoSaveSlug };
  });

  const performAutoSave = useCallback(async () => {
    const d = latestRef.current;
    if (!profile?.id || !d.title.trim()) return;
    setAutoSaveStatus("saving");
    const total = d.chapters.map((c) => c.content).join(" ");

    if (d.autoSaveId) {
      // UPDATE existing draft
      await supabase.from("stories").update({
        title: d.title.trim(),
        description: d.description.trim() || null,
        category_id: d.storyType === "blog" ? null : d.categoryId || null,
        story_type: d.storyType,
        language: d.language,
        location: d.location.trim() || null,
        is_anonymous: d.anonymous,
        is_series: d.chapters.length > 1,
        reading_minutes: readingMinutes(total),
        cover_key: d.coverKey,
      }).eq("id", d.autoSaveId);

      await supabase.from("chapters").upsert(
        d.chapters.map((c, i) => ({
          story_id: d.autoSaveId!,
          chapter_number: i + 1,
          title: c.title.trim() || `Chapter ${i + 1}`,
          content: c.content,
          reading_minutes: readingMinutes(c.content),
        })),
        { onConflict: "story_id,chapter_number" },
      );
    } else {
      // INSERT new draft — generate ID client-side to avoid SELECT-after-INSERT RLS issues
      const newId = crypto.randomUUID();
      const slug = `${slugify(d.title)}-${Math.random().toString(36).slice(2, 6)}`;

      const { error: insErr } = await supabase.from("stories").insert({
        id: newId,
        slug,
        title: d.title.trim(),
        description: d.description.trim() || null,
        author_id: profile.id,
        category_id: d.storyType === "blog" ? null : d.categoryId || null,
        story_type: d.storyType,
        language: d.language,
        status: "draft",
        location: d.location.trim() || null,
        is_anonymous: d.anonymous,
        is_series: d.chapters.length > 1,
        reading_minutes: readingMinutes(total),
        cover_key: d.coverKey,
      });

      if (insErr) {
        console.error("Auto-save failed:", insErr.message);
        setAutoSaveStatus("idle");
        return;
      }
      setAutoSaveId(newId);
      setAutoSaveSlug(slug);
      await supabase.from("chapters").insert(
        d.chapters.map((c, i) => ({
          story_id: newId,
          chapter_number: i + 1,
          title: c.title.trim() || `Chapter ${i + 1}`,
          content: c.content,
          reading_minutes: readingMinutes(c.content),
        })),
      );
    }
    void queryClient.invalidateQueries({ queryKey: ["my-stories"] });
    setAutoSaveStatus("saved");
    setLastSaved(new Date());
  }, [profile]);

  // Debounce auto-save on any content change
  useEffect(() => {
    if (!title.trim()) return;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(performAutoSave, 3000);
    setAutoSaveStatus("idle");
    return () => { if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current); };
  }, [title, description, chapters, categoryId, storyType, language, location, anonymous, coverKey, performAutoSave]);

  const words = chapters.reduce((n, c) => n + c.content.trim().split(/\s+/).filter(Boolean).length, 0);

  const update = (i: number, patch: Partial<Chapter>) =>
    setChapters((cs) => cs.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));

  const submit = async (status: "draft" | "pending") => {
    if (!profile?.id) return;
    if (!title.trim()) {
      toast("Add a title before saving.");
      return;
    }
    if (status === "pending" && !chapters[0]?.content.trim()) {
      toast(isBlog ? "Write your blog before submitting for review." : "Write at least one chapter before submitting for review.");
      return;
    }
    setSaving(true);
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    const total = chapters.map((c) => c.content).join(" ");

    if (autoSaveId) {
      // Reuse the auto-saved draft — just update status and fields
      const { error } = await supabase.from("stories").update({
        title: title.trim(),
        description: description.trim() || null,
        category_id: isBlog ? null : categoryId || null,
        story_type: storyType,
        language,
        status,
        location: location.trim() || null,
        is_anonymous: anonymous,
        is_series: chapters.length > 1,
        reading_minutes: readingMinutes(total),
        cover_key: coverKey,
      }).eq("id", autoSaveId);

      if (error) { toast(error.message); setSaving(false); return; }

      await supabase.from("chapters").upsert(
        chapters.map((c, i) => ({
          story_id: autoSaveId,
          chapter_number: i + 1,
          title: c.title.trim() || `Chapter ${i + 1}`,
          content: c.content.trim(),
          reading_minutes: readingMinutes(c.content),
        })),
        { onConflict: "story_id,chapter_number" },
      );
    } else {
      // Generate ID client-side to avoid relying on SELECT-after-INSERT
      const newId = crypto.randomUUID();
      const slug = autoSaveSlug || `${slugify(title)}-${Math.random().toString(36).slice(2, 6)}`;

      const { error } = await supabase.from("stories").insert({
        id: newId,
        slug,
        title: title.trim(),
        description: description.trim() || null,
        author_id: profile.id,
        category_id: isBlog ? null : categoryId || null,
        story_type: storyType,
        language,
        status,
        location: location.trim() || null,
        is_anonymous: anonymous,
        is_series: chapters.length > 1,
        reading_minutes: readingMinutes(total),
        cover_key: coverKey,
      });

      if (error) { toast(error.message); setSaving(false); return; }

      const { error: chErr } = await supabase.from("chapters").insert(
        chapters.map((c, i) => ({
          story_id: newId,
          chapter_number: i + 1,
          title: c.title.trim() || `Chapter ${i + 1}`,
          content: c.content.trim(),
          reading_minutes: readingMinutes(c.content),
        })),
      );
      if (chErr) { toast(chErr.message); setSaving(false); return; }
    }

    setSaving(false);
    toast(status === "draft" ? "Draft saved." : "Submitted for review.");
    await queryClient.refetchQueries({ queryKey: ["my-stories"] });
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
          <Link to="/auth" search={{ mode: "signup" }}>Create an account</Link>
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
          {isBlog ? "Share your" : "Write something"}
          <br />
          {isBlog ? "experience." : "they'll regret reading."}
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
              placeholder={isBlog ? "My first solo trip to Puri" : "The Last Train from Barog"}
              className="mt-2 font-title text-lg"
            />
          </div>

          <div>
            <Label htmlFor="desc">{isBlog ? "Short summary" : "Hook"}</Label>
            <Textarea
              id="desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={300}
              rows={3}
              placeholder={isBlog ? "One or two lines about your blog." : "One or two lines that make them click."}
              className="mt-2"
            />
          </div>

          {/* Cover image upload */}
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
                {uploading ? (
                  <Loader2 className="size-6 animate-spin" />
                ) : (
                  <ImagePlus className="size-6" />
                )}
                <span className="text-sm font-medium">
                  {uploading ? "Uploading…" : "Click to upload a cover photo"}
                </span>
                <span className="text-xs text-faint">JPG, PNG or WebP · max 8 MB</span>
              </button>
            )}
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {!isBlog && (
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
)}
            <StoryTypeSelect value={storyType} onChange={setStoryType} chapterCount={chapters.length} />
          </div>

          <StoryLanguageSelect value={language} onChange={setLanguage} />

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <Label htmlFor="loc">Where did it happen?{isBlog && " (optional)"}</Label>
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
              {!isBlog && (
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
              )}
              <Textarea
                value={c.content}
                onChange={(e) => {
                  update(i, { content: e.target.value });
                  if (suggestionTimer.current) clearTimeout(suggestionTimer.current);
                  suggestionTimer.current = setTimeout(() => {
                    if (e.target.value.trim().length > 20) {
                      setVisibleSuggestions(pickSuggestions(e.target.value));
                    }
                  }, 800);
                }}
                onFocus={() => {
                  setFocusedChapter(i);
                  if (c.content.trim().length > 20) setVisibleSuggestions(pickSuggestions(c.content));
                }}
                onBlur={() => {
                  setTimeout(() => setFocusedChapter(null), 200);
                }}
                rows={14}
                aria-label={isBlog ? "Your blog" : `Chapter ${i + 1}`}
                placeholder={isBlog ? "Tell us what happened, in your own words…" : "It started with a sound I couldn't explain…"}
                className="prose-story resize-y bg-transparent text-base leading-relaxed"
                style={{ fontFamily: "var(--font-reading)" }}
              />

              {/* Suggestions panel */}
              {!isBlog && focusedChapter === i && visibleSuggestions.length > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-faint">
                    Continue with…
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {visibleSuggestions.map((s, si) => (
                      <button
                        key={si}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          const joined = c.content.trimEnd() + " " + s + " ";
                          update(i, { content: joined });
                          setVisibleSuggestions(pickSuggestions(joined));
                        }}
                        className="cursor-pointer rounded-lg border border-border bg-background px-3 py-2 text-left text-[13px] text-muted-foreground transition-all hover:border-accent/40 hover:bg-accent/5 hover:text-foreground"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-4">
            {!isBlog && (
            <Button
              variant="outline"
              onClick={() =>
                setChapters((cs) => [...cs, { title: `Chapter ${cs.length + 1}`, content: "" }])
              }
            >
              <Plus /> Add chapter
            </Button>
            )}
            <p className="text-xs text-faint">
              {words} words · about {readingMinutes(chapters.map((c) => c.content).join(" "))} min
            </p>
          </div>

          <hr className="blood-rule" />

          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Auto-save indicator */}
            <p className="text-xs text-faint">
              {autoSaveStatus === "saving" && (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="size-3 animate-spin" /> Auto-saving…
                </span>
              )}
              {autoSaveStatus === "saved" && lastSaved && (
                <span className="inline-flex items-center gap-1.5 text-green-600 dark:text-green-400">
                  <span className="size-1.5 rounded-full bg-current" />
                  Draft auto-saved · {lastSaved.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              )}
            </p>

            <div className="flex gap-3">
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
    </div>
  );
}
