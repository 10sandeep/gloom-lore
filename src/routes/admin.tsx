import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import {
  AlertCircle,
  BadgeCheck,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Feather,
  Flame,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  PenLine,
  Plus,
  RotateCcw,
  Shield,
  Star,
  Trash2,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { adminStatsQuery, categoriesQuery } from "@/lib/data";
import { useProfile } from "@/hooks/use-auth";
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
import { compactNumber, timeAgo } from "@/lib/format";

/* ─── Admin PIN gate (2-step verification) ───────────────────────────── */

function AdminPinGate({ onVerified }: { onVerified: () => void }) {
  const [pin, setPin] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const expectedPin = import.meta.env["VITE_ADMIN_PIN"] as string | undefined;

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expectedPin) {
      setError(true);
      return;
    }
    if (pin === expectedPin) {
      sessionStorage.setItem("gloom_admin_ok", "1");
      onVerified();
    } else {
      setError(true);
      setAttempts((n) => n + 1);
      setPin("");
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-xl">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="grid size-14 place-items-center rounded-2xl bg-accent/10 ring-1 ring-accent/20">
            <Lock className="size-6 text-accent" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold">Admin Verification</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter your admin PIN to continue.
            </p>
          </div>
        </div>

        {!expectedPin ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <code className="font-mono">VITE_ADMIN_PIN</code> is not set in <code>.env</code>.
            Add it and restart the server.
          </div>
        ) : (
          <form onSubmit={verify} className="space-y-4">
            <div className="relative">
              <input
                type={show ? "text" : "password"}
                value={pin}
                onChange={(e) => { setPin(e.target.value); setError(false); }}
                placeholder="Admin PIN"
                autoFocus
                className="h-11 w-full rounded-md border border-border bg-background px-4 pr-10 text-sm font-mono tracking-widest outline-none placeholder:text-faint placeholder:tracking-normal focus:border-accent/50"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-faint hover:text-foreground"
              >
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>

            {error && (
              <p className="text-xs text-destructive">
                {attempts >= 3
                  ? "Too many failed attempts. Check your PIN in .env."
                  : "Incorrect PIN. Try again."}
              </p>
            )}

            <Button variant="hero" className="w-full" type="submit">
              <KeyRound className="size-4" /> Verify & Enter
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-[11px] text-faint">
          Change the PIN anytime via <code className="font-mono">VITE_ADMIN_PIN</code> in <code>.env</code>
        </p>
      </div>
    </div>
  );
}
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  component: AdminPanel,
  head: () => ({ meta: [{ title: "Admin Panel — Galpalipi" }] }),
});

/* ─── Data queries ──────────────────────────────────────────────────── */

// Single RPC call — replaces 4 separate COUNT queries
const useAdminStats = () =>
  useQuery({
    ...adminStatsQuery(),
    select: (d) => ({
      totalStories:   d.total_stories,
      pending:        d.pending_stories,
      totalUsers:     d.total_users,
      totalComments:  d.total_comments,
      totalViews:     d.total_views,
    }),
  });

const useAdminStories = () =>
  useQuery({
    queryKey: ["admin-stories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stories")
        .select(
          "id, title, slug, status, is_featured, view_count, rating, created_at, story_type, reading_minutes, profiles:author_id(display_name, username), categories:category_id(name)",
        )
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

const useAdminUsers = () =>
  useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name, is_verified_writer, created_at, bio")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

const useAdminComments = () =>
  useQuery({
    queryKey: ["admin-comments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select(
          "id, body, created_at, is_removed, profiles:author_id(display_name, username), stories:story_id(title, slug)",
        )
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

/* ─── Status badge ───────────────────────────────────────────────────── */

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    published: "bg-green-100 text-green-700 border border-green-200",
    draft: "bg-gray-100 text-gray-500 border border-gray-200",
    pending: "bg-amber-100 text-amber-700 border border-amber-200",
    rejected: "bg-red-100 text-red-600 border border-red-200",
  };
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide", styles[status] ?? styles["draft"])}>
      {status}
    </span>
  );
}

/* ─── Stat card ─────────────────────────────────────────────────────── */

function StatCard({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  accent: string;
}) {
  return (
    <div className={cn("rounded-2xl border p-5", accent)}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            {label}
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold text-foreground">
            {compactNumber(value)}
          </p>
        </div>
        <div className="rounded-xl p-2 bg-white/60">{icon}</div>
      </div>
    </div>
  );
}

/* ─── Main component ─────────────────────────────────────────────────── */

/* ─── Helpers (shared with AdminWriteStory) ──────────────────────────── */

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

const readingMinutes = (text: string) =>
  Math.max(1, Math.round(text.trim().split(/\s+/).length / 220));

type Chapter = { title: string; content: string };

/* ─── Admin story composer ───────────────────────────────────────────── */

function AdminWriteStory({ onPublished }: { onPublished?: () => void }) {
  const { data: profile } = useProfile();
  const qc = useQueryClient();
  const { data: categories = [] } = useQuery(categoriesQuery());

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [storyType, setStoryType] = useState<"fiction" | "true_experience">("fiction");
  const [location, setLocation] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [chapters, setChapters] = useState<Chapter[]>([{ title: "Chapter One", content: "" }]);
  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverKey, setCoverKey] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const words = chapters.reduce((n, c) => n + c.content.trim().split(/\s+/).filter(Boolean).length, 0);
  const update = (i: number, patch: Partial<Chapter>) =>
    setChapters((cs) => cs.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));

  const resetForm = () => {
    setTitle(""); setDescription(""); setCategoryId(""); setStoryType("fiction");
    setLocation(""); setAnonymous(false);
    setChapters([{ title: "Chapter One", content: "" }]);
    setCoverUrl(null); setCoverKey(null);
  };

  const uploadCover = async (file: File) => {
    if (!profile?.id) return;
    if (file.size > 8 * 1024 * 1024) { toast("Image must be under 8 MB."); return; }
    setUploading(true);
    const ext = file.name.split(".").pop();
    const path = `${profile.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("story-covers").upload(path, file, { upsert: true });
    if (error) { toast.error("Upload failed: " + error.message); setUploading(false); return; }
    const { data } = supabase.storage.from("story-covers").getPublicUrl(path);
    setCoverUrl(data.publicUrl);
    setCoverKey(data.publicUrl);
    setUploading(false);
  };

  const save = async (status: "draft" | "published") => {
    if (!profile?.id) { toast.error("Not signed in."); return; }
    if (!title.trim()) { toast("Add a title."); return; }
    if (status === "published" && !chapters[0]?.content.trim()) {
      toast("Write at least one chapter before publishing.");
      return;
    }
    setSaving(status === "published" ? "publish" : "draft");
    const newId = crypto.randomUUID();
    const slug = `${slugify(title)}-${Math.random().toString(36).slice(2, 6)}`;
    const total = chapters.map((c) => c.content).join(" ");

    const { error } = await supabase.from("stories").insert({
      id: newId, slug,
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
      cover_key: coverKey,
    });

    if (error) { toast.error(error.message); setSaving(null); return; }

    const { error: chErr } = await supabase.from("chapters").insert(
      chapters.map((c, i) => ({
        story_id: newId,
        chapter_number: i + 1,
        title: c.title.trim() || `Chapter ${i + 1}`,
        content: c.content.trim(),
        reading_minutes: readingMinutes(c.content),
      })),
    );
    if (chErr) { toast.error(chErr.message); setSaving(null); return; }

    setSaving(null);
    void qc.invalidateQueries({ queryKey: ["admin-stories"] });
    void qc.invalidateQueries({ queryKey: ["admin-stats"] });
    toast.success(status === "published" ? "Story published!" : "Saved as draft.");
    resetForm();
    onPublished?.();
  };

  return (
    <div className="space-y-6 rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-2 border-b border-border pb-4">
        <Feather className="size-4 text-accent" />
        <h2 className="font-semibold">Compose & Publish</h2>
        <span className="ml-auto rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-accent">
          Admin bypass — publishes immediately
        </span>
      </div>

      {/* Title */}
      <div>
        <Label htmlFor="aw-title">Title <span className="text-destructive">*</span></Label>
        <Input
          id="aw-title" value={title} onChange={(e) => setTitle(e.target.value)}
          maxLength={120} placeholder="The Last Train from Barog"
          className="mt-2 text-lg font-semibold"
        />
      </div>

      {/* Hook / description */}
      <div>
        <Label htmlFor="aw-desc">Hook</Label>
        <Textarea
          id="aw-desc" value={description} onChange={(e) => setDescription(e.target.value)}
          maxLength={300} rows={2}
          placeholder="One or two lines that make readers click."
          className="mt-2"
        />
      </div>

      {/* Cover image */}
      <div>
        <Label>Cover Image</Label>
        <input
          ref={fileInputRef} type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadCover(f); }}
        />
        {coverUrl ? (
          <div className="relative mt-2 overflow-hidden rounded-xl border border-border">
            <img src={coverUrl} alt="Cover" className="h-44 w-full object-cover" />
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
            className="mt-2 flex w-full cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-background py-8 text-muted-foreground transition hover:border-accent/50 hover:bg-accent/5 disabled:opacity-50"
          >
            {uploading ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
            <span className="text-sm font-medium">{uploading ? "Uploading…" : "Upload cover photo"}</span>
            <span className="text-xs text-faint">JPG, PNG, WebP · max 8 MB</span>
          </button>
        )}
      </div>

      {/* Category + Type */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Category</Label>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger className="mt-2"><SelectValue placeholder="Choose a category" /></SelectTrigger>
            <SelectContent>
              {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Type</Label>
          <Select value={storyType} onValueChange={(v) => setStoryType(v as typeof storyType)}>
            <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="fiction">Fiction</SelectItem>
              <SelectItem value="true_experience">True encounter</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Location + anonymous */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="aw-loc">Where did it happen?</Label>
          <Input id="aw-loc" value={location} onChange={(e) => setLocation(e.target.value)}
            placeholder="Shimla, Himachal Pradesh" className="mt-2" />
        </div>
        <div className="flex items-end gap-3 pb-2">
          <Switch id="aw-anon" checked={anonymous} onCheckedChange={setAnonymous} />
          <Label htmlFor="aw-anon" className="text-muted-foreground">Publish anonymously</Label>
        </div>
      </div>

      <hr className="border-border" />

      {/* Chapters */}
      {chapters.map((c, i) => (
        <div key={i} className="space-y-3 rounded-lg border border-border bg-background p-4">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-faint">
                Chapter {i + 1} Title
              </p>
              <Input
                value={c.title} onChange={(e) => update(i, { title: e.target.value })}
                className="font-semibold" placeholder={`Chapter ${i + 1}`}
              />
            </div>
            {chapters.length > 1 && (
              <Button variant="ghost" size="icon" className="mt-5 shrink-0"
                onClick={() => setChapters((cs) => cs.filter((_, idx) => idx !== i))}>
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
          <Textarea
            value={c.content}
            onChange={(e) => update(i, { content: e.target.value })}
            rows={12}
            placeholder="It started with a sound I couldn't explain…"
            className="resize-y text-sm leading-relaxed"
          />
        </div>
      ))}

      {/* Add chapter + word count */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" onClick={() => setChapters((cs) => [...cs, { title: `Chapter ${cs.length + 1}`, content: "" }])}>
          <Plus className="size-4" /> Add chapter
        </Button>
        <p className="text-xs text-faint">
          {words} words · ~{readingMinutes(chapters.map((c) => c.content).join(" "))} min read
        </p>
      </div>

      <hr className="border-border" />

      {/* Action buttons */}
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="outline" disabled={!!saving} onClick={() => void save("draft")}>
          {saving === "draft" ? <Loader2 className="size-4 animate-spin" /> : null}
          Save as Draft
        </Button>
        <Button variant="hero" size="lg" disabled={!!saving} onClick={() => void save("published")}>
          {saving === "publish" ? <Loader2 className="size-4 animate-spin" /> : <Feather className="size-4" />}
          Publish Now
        </Button>
      </div>
    </div>
  );
}

/* ─── Main component ─────────────────────────────────────────────────── */

type Tab = "overview" | "stories" | "users" | "comments" | "publish";

function AdminPanel() {
  const [pinVerified, setPinVerified] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem("gloom_admin_ok") === "1",
  );
  const [tab, setTab] = useState<Tab>("overview");
  const [resetTarget, setResetTarget] = useState<{ username: string; email: string } | null>(null);
  const [resetEmail, setResetEmail] = useState("");
  const [sendingReset, setSendingReset] = useState(false);
  const qc = useQueryClient();

  if (!pinVerified) {
    return <AdminPinGate onVerified={() => setPinVerified(true)} />;
  }

  const { data: stats } = useAdminStats();
  const { data: allStories = [], isLoading: storiesLoading } = useAdminStories();
  const { data: users = [], isLoading: usersLoading } = useAdminUsers();
  const { data: comments = [], isLoading: commentsLoading } = useAdminComments();

  const pending = allStories.filter((s) => s.status !== "published" && s.status !== "rejected");
  const published = allStories.filter((s) => s.status === "published");
  const rejected = allStories.filter((s) => s.status === "rejected");

  /* ── Story actions ── */
  const approveStory = async (id: string) => {
    const { error } = await supabase.from("stories").update({ status: "published" }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Story approved and published.");
    void qc.invalidateQueries({ queryKey: ["admin-stories"] });
    void qc.invalidateQueries({ queryKey: ["admin-stats"] });
  };

  const rejectStory = async (id: string) => {
    const { error } = await supabase.from("stories").update({ status: "rejected" }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Story rejected.");
    void qc.invalidateQueries({ queryKey: ["admin-stories"] });
    void qc.invalidateQueries({ queryKey: ["admin-stats"] });
  };

  const unpublishStory = async (id: string) => {
    const { error } = await supabase.from("stories").update({ status: "draft" }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Story unpublished.");
    void qc.invalidateQueries({ queryKey: ["admin-stories"] });
    void qc.invalidateQueries({ queryKey: ["admin-stats"] });
  };

  const toggleFeature = async (id: string, current: boolean) => {
    const { error } = await supabase.from("stories").update({ is_featured: !current }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(current ? "Removed from featured." : "Story featured!");
    void qc.invalidateQueries({ queryKey: ["admin-stories"] });
  };

  /* ── User actions ── */
  const toggleVerify = async (id: string, current: boolean) => {
    const { error } = await supabase.from("profiles").update({ is_verified_writer: !current }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(current ? "Writer verification removed." : "Writer verified!");
    void qc.invalidateQueries({ queryKey: ["admin-users"] });
  };

  /* ── Password reset ── */
  const sendResetEmail = async (email: string) => {
    if (!email.trim()) { toast.error("Enter a valid email."); return; }
    setSendingReset(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSendingReset(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Password reset link sent to ${email}`);
    setResetTarget(null);
    setResetEmail("");
  };

  /* ── Comment actions ── */
  const removeComment = async (id: string) => {
    const { error } = await supabase.from("comments").update({ is_removed: true }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Comment removed.");
    void qc.invalidateQueries({ queryKey: ["admin-comments"] });
  };

  const restoreComment = async (id: string) => {
    const { error } = await supabase.from("comments").update({ is_removed: false }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Comment restored.");
    void qc.invalidateQueries({ queryKey: ["admin-comments"] });
  };

  const TABS: { id: Tab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "overview",  label: "Overview",      icon: <LayoutDashboard className="size-4" /> },
    { id: "stories",   label: "Stories",        icon: <BookOpen className="size-4" />, badge: pending.length },
    { id: "users",     label: "Users",          icon: <Users className="size-4" /> },
    { id: "comments",  label: "Comments",       icon: <MessageSquare className="size-4" /> },
    { id: "publish",   label: "Write & Publish", icon: <PenLine className="size-4" /> },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <div className="sticky top-0 z-50 border-b border-border bg-card/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <Shield className="size-5 text-accent" />
            <span className="font-display text-base font-bold">Admin Panel</span>
            <span className="rounded-full bg-elevated px-2 py-0.5 text-[10px] font-medium uppercase tracking-widest text-faint">
              Galpalipi
            </span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {pending.length > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                <AlertCircle className="size-3" /> {pending.length} pending
              </span>
            )}
            <Button variant="ghost" size="sm" asChild>
              <Link to="/">← Back to site</Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Tab bar */}
        <div className="mb-6 flex gap-1 rounded-xl border border-border bg-card p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "relative flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                tab === t.id
                  ? "bg-primary text-primary-foreground shadow"
                  : "text-muted-foreground hover:bg-elevated hover:text-foreground",
              )}
            >
              {t.icon}
              <span className="hidden sm:inline">{t.label}</span>
              {!!t.badge && t.badge > 0 && (
                <span className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                  tab === t.id ? "bg-white/25 text-white" : "bg-accent text-white",
                )}>
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ════════════ OVERVIEW ════════════ */}
        {tab === "overview" && (
          <div className="space-y-6">
            {/* Stats row */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              <StatCard label="Total Stories" value={stats?.totalStories ?? 0} icon={<BookOpen className="size-5 text-accent" />} accent="bg-red-50 border-red-100" />
              <StatCard label="Pending" value={stats?.pending ?? 0} icon={<AlertCircle className="size-5 text-amber-500" />} accent="bg-amber-50 border-amber-100" />
              <StatCard label="Users" value={stats?.totalUsers ?? 0} icon={<Users className="size-5 text-blue-500" />} accent="bg-blue-50 border-blue-100" />
              <StatCard label="Comments" value={stats?.totalComments ?? 0} icon={<MessageSquare className="size-5 text-green-600" />} accent="bg-green-50 border-green-100" />
              <StatCard label="Total Views" value={stats?.totalViews ?? 0} icon={<Eye className="size-5 text-purple-500" />} accent="bg-purple-50 border-purple-100" />
            </div>

            {/* Pending approval banner */}
            {pending.length > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50">
                <div className="flex items-center gap-2 border-b border-amber-200 px-5 py-3">
                  <AlertCircle className="size-4 text-amber-600" />
                  <h2 className="font-semibold text-amber-800">{pending.length} stories waiting for approval</h2>
                </div>
                <div className="divide-y divide-amber-100">
                  {pending.slice(0, 6).map((s) => {
                    const profile = s.profiles as any;
                    return (
                      <div key={s.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{s.title}</p>
                          <p className="text-xs text-muted-foreground">
                            by {profile?.display_name ?? "Unknown"} · {s.reading_minutes} min · {timeAgo(s.created_at)}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <Button size="sm" variant="hero" onClick={() => approveStory(s.id)}>
                            <Check className="size-3" /> Approve
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => rejectStory(s.id)}>
                            <X className="size-3" /> Reject
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                  {pending.length > 6 && (
                    <div className="px-5 py-3">
                      <button onClick={() => setTab("stories")} className="text-xs font-medium text-accent hover:underline">
                        View all {pending.length} pending stories →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Top stories */}
            <div className="rounded-2xl border border-border bg-card">
              <div className="flex items-center gap-2 border-b border-border px-5 py-3">
                <TrendingUp className="size-4 text-accent" />
                <h2 className="font-semibold">Top Stories by Views</h2>
              </div>
              <div className="divide-y divide-border">
                {[...published]
                  .sort((a, b) => b.view_count - a.view_count)
                  .slice(0, 10)
                  .map((s, i) => {
                    const profile = s.profiles as any;
                    const category = s.categories as any;
                    return (
                      <div key={s.id} className="flex items-center gap-4 px-5 py-3">
                        <span className="w-6 text-center text-xs font-bold text-faint">#{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <Link to="/story/$slug" params={{ slug: s.slug }} className="truncate text-sm font-medium hover:text-accent">
                            {s.title}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {profile?.display_name ?? "—"} · {category?.name ?? "—"}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-faint shrink-0">
                          <span className="inline-flex items-center gap-1"><Eye className="size-3" /> {compactNumber(s.view_count)}</span>
                          <span className="inline-flex items-center gap-1 text-gold"><Star className="size-3 fill-current" /> {s.rating}</span>
                          {s.is_featured && (
                            <span className="rounded-full bg-gold/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-gold">Featured</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {/* ════════════ STORIES ════════════ */}
        {tab === "stories" && (
          <div className="space-y-5">
            {/* Pending */}
            {pending.length > 0 && (
              <div className="overflow-hidden rounded-2xl border border-amber-200">
                <div className="bg-amber-50 px-5 py-3">
                  <h2 className="font-semibold text-amber-800">Pending Approval ({pending.length})</h2>
                </div>
                <div className="divide-y divide-amber-100">
                  {pending.map((s) => {
                    const profile = s.profiles as any;
                    const category = s.categories as any;
                    return (
                      <div key={s.id} className="flex flex-col gap-3 bg-amber-50/40 px-5 py-4 sm:flex-row sm:items-center">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-sm">{s.title}</span>
                            <StatusBadge status={s.status} />
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {profile?.display_name ?? "Unknown"} · {category?.name ?? "—"} · {s.reading_minutes} min · {timeAgo(s.created_at)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Link to="/story/$slug" params={{ slug: s.slug }}>
                            <Button size="sm" variant="ghost"><Eye className="size-3" /> Preview</Button>
                          </Link>
                          <Button size="sm" variant="hero" onClick={() => approveStory(s.id)}>
                            <Check className="size-3" /> Approve
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => rejectStory(s.id)}>
                            <X className="size-3" /> Reject
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Published */}
            <div className="overflow-hidden rounded-2xl border border-border">
              <div className="border-b border-border bg-card px-5 py-3">
                <h2 className="font-semibold">Published ({published.length})</h2>
              </div>
              <div className="divide-y divide-border">
                {storiesLoading && <div className="p-8 text-center text-sm text-faint">Loading stories…</div>}
                {published.map((s) => {
                  const profile = s.profiles as any;
                  const category = s.categories as any;
                  return (
                    <div key={s.id} className="flex flex-col gap-3 bg-card px-5 py-4 sm:flex-row sm:items-center">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link to="/story/$slug" params={{ slug: s.slug }} className="font-medium text-sm hover:text-accent">
                            {s.title}
                          </Link>
                          {s.is_featured && (
                            <span className="rounded-full bg-gold/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-gold">Featured</span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {profile?.display_name ?? "—"} · {category?.name ?? "—"} ·{" "}
                          <Eye className="inline size-3" /> {compactNumber(s.view_count)} ·{" "}
                          ⭐ {s.rating} · {timeAgo(s.created_at)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          size="sm"
                          variant={s.is_featured ? "gold" : "outline"}
                          onClick={() => toggleFeature(s.id, s.is_featured)}
                        >
                          <Flame className="size-3" />
                          {s.is_featured ? "Unfeature" : "Feature"}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => unpublishStory(s.id)}>
                          <X className="size-3" /> Unpublish
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Rejected */}
            {rejected.length > 0 && (
              <div className="overflow-hidden rounded-2xl border border-red-100">
                <div className="bg-red-50 px-5 py-3">
                  <h2 className="font-semibold text-red-700">Rejected ({rejected.length})</h2>
                </div>
                <div className="divide-y divide-red-50">
                  {rejected.map((s) => {
                    const profile = s.profiles as any;
                    return (
                      <div key={s.id} className="flex flex-col gap-3 bg-card px-5 py-4 sm:flex-row sm:items-center">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm opacity-70">{s.title}</p>
                          <p className="text-xs text-muted-foreground">{profile?.display_name ?? "—"} · {timeAgo(s.created_at)}</p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => approveStory(s.id)}>
                          <Check className="size-3" /> Re-approve
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ════════════ USERS ════════════ */}
        {tab === "users" && (
          <div className="space-y-4">
            {/* Password info banner */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
              <Lock className="mt-0.5 size-4 shrink-0 text-blue-500" />
              <p>
                <span className="font-semibold">Passwords are hashed</span> and cannot be viewed by anyone, including admins. Use{" "}
                <span className="font-semibold">Reset Password</span> to send the user a secure link to set a new password.
              </p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-border">
              <div className="border-b border-border bg-card px-5 py-3">
                <h2 className="font-semibold">All Users ({users.length})</h2>
              </div>
              <div className="divide-y divide-border">
                {usersLoading && <div className="p-8 text-center text-sm text-faint">Loading users…</div>}
                {users.map((u) => (
                  <div key={u.id} className="flex flex-col gap-3 bg-card px-5 py-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="grid size-10 shrink-0 place-items-center rounded-full bg-elevated text-sm font-bold">
                        {u.display_name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-medium">
                          {u.display_name}
                          {u.is_verified_writer && <BadgeCheck className="size-4 text-gold" />}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          @{u.username} · Joined {timeAgo(u.created_at)}
                        </p>
                        {u.bio && (
                          <p className="mt-0.5 text-xs text-faint line-clamp-1">{u.bio}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant={u.is_verified_writer ? "gold" : "outline"}
                        onClick={() => toggleVerify(u.id, u.is_verified_writer)}
                      >
                        <BadgeCheck className="size-3" />
                        {u.is_verified_writer ? "Unverify" : "Verify Writer"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-amber-700 border-amber-200 hover:bg-amber-50"
                        onClick={() => { setResetTarget({ username: u.username, email: "" }); setResetEmail(""); }}
                      >
                        <RotateCcw className="size-3" /> Reset Password
                      </Button>
                      <Link to="/u/$username" params={{ username: u.username }}>
                        <Button size="sm" variant="ghost">
                          <Eye className="size-3" /> View
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Reset password dialog */}
            {resetTarget && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm">
                <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
                  <div className="mb-5 flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="grid size-10 place-items-center rounded-xl bg-amber-100">
                        <RotateCcw className="size-5 text-amber-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">Reset Password</h3>
                        <p className="text-xs text-muted-foreground">for @{resetTarget.username}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setResetTarget(null)}
                      className="rounded-lg p-1 text-faint hover:bg-elevated hover:text-foreground"
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  <p className="mb-4 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2.5 text-xs text-blue-800">
                    A secure password reset link will be sent to the user's email. They click the link to set a new password — no common password is shared.
                  </p>

                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="reset-email" className="text-xs">User's email address</Label>
                      <div className="relative mt-1.5">
                        <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
                        <input
                          id="reset-email"
                          type="email"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          placeholder="user@example.com"
                          className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-4 text-sm outline-none focus:border-accent/50"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => setResetTarget(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="hero"
                        className="flex-1"
                        disabled={sendingReset || !resetEmail.trim()}
                        onClick={() => void sendResetEmail(resetEmail)}
                      >
                        {sendingReset ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
                        Send Reset Link
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ════════════ WRITE & PUBLISH ════════════ */}
        {tab === "publish" && (
          <AdminWriteStory onPublished={() => setTab("stories")} />
        )}

        {/* ════════════ COMMENTS ════════════ */}
        {tab === "comments" && (
          <div className="overflow-hidden rounded-2xl border border-border">
            <div className="border-b border-border bg-card px-5 py-3">
              <h2 className="font-semibold">All Comments ({comments.length})</h2>
            </div>
            <div className="divide-y divide-border">
              {commentsLoading && <div className="p-8 text-center text-sm text-faint">Loading comments…</div>}
              {comments.map((c) => {
                const profile = c.profiles as any;
                const story = c.stories as any;
                return (
                  <div key={c.id} className={cn("flex gap-4 bg-card px-5 py-4", c.is_removed && "opacity-50")}>
                    {/* Avatar */}
                    <div className="grid size-8 shrink-0 place-items-center rounded-full bg-elevated text-[11px] font-bold">
                      {(profile?.display_name ?? "R").slice(0, 2).toUpperCase()}
                    </div>
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-foreground">{profile?.display_name ?? "Unknown"}</span>
                        <span className="text-faint">on</span>
                        {story?.slug ? (
                          <Link to="/story/$slug" params={{ slug: story.slug }} className="font-medium text-accent hover:underline truncate max-w-[200px]">
                            {story?.title ?? "Unknown story"}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">{story?.title ?? "Unknown story"}</span>
                        )}
                        <span className="text-faint">·</span>
                        <span className="text-faint">{timeAgo(c.created_at)}</span>
                        {c.is_removed && (
                          <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-600">Removed</span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-foreground">{c.body}</p>
                    </div>
                    {/* Action */}
                    <div className="shrink-0">
                      {c.is_removed ? (
                        <Button size="sm" variant="ghost" onClick={() => restoreComment(c.id)}>
                          <Check className="size-3" /> Restore
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => removeComment(c.id)}
                        >
                          <Trash2 className="size-3.5" /> Remove
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
