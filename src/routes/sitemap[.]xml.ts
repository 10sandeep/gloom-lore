import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { absoluteUrl } from "@/lib/seo";

const PAGES = [
  "/", "/discover", "/true-encounters", "/blogs", "/series", "/writers", "/community",
];
const PAGE_SIZE = 1000;
const MAX_STORIES = 40_000; // a sitemap may hold 50,000 links

const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const entry = (path: string, lastmod?: string | null) =>
  `<url><loc>${escapeXml(absoluteUrl(path))}</loc>${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ""}</url>`;

async function publishedStories() {
  const all = [];
  for (let from = 0; from < MAX_STORIES; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("stories")
      .select("slug, published_at, is_anonymous, profiles:author_id ( username ), categories:category_id ( slug )")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    all.push(...data);
    if (data.length < PAGE_SIZE) break;
  }
  return all;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const stories = await publishedStories();
          const writers = new Set(stories.flatMap((s) => (!s.is_anonymous && s.profiles ? [s.profiles.username] : [])));
          const categories = new Set(stories.flatMap((s) => (s.categories ? [s.categories.slug] : [])));
          const urls = [
            ...PAGES.map((p) => entry(p)),
            ...[...categories].map((c) => entry(`/discover?category=${encodeURIComponent(c)}`)),
            ...stories.map((s) => entry(`/story/${encodeURIComponent(s.slug)}`, s.published_at)),
            ...[...writers].map((w) => entry(`/u/${encodeURIComponent(w)}`)),
          ];
          return new Response(
            `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
            {
              headers: {
                "content-type": "application/xml; charset=utf-8",
                "cache-control": "public, max-age=0, s-maxage=3600",
              },
            },
          );
        } catch (error) {
          console.error(error);
          return new Response("Sitemap temporarily unavailable", { status: 503 });
        }
      },
    },
  },
});
