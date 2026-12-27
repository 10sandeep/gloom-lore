import platformCover from "@/assets/hero-platform.jpg";

export const SITE_URL = "https://galpalipi.bloomstack.in";

export const absoluteUrl = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path}`);

/** Structured data for a route's `scripts`. Escaped, because titles are written by users. */
export const jsonLd = (data: unknown) => ({
  type: "application/ld+json",
  children: JSON.stringify(data).replace(/</g, "\\u003c"),
});

export const NOINDEX = { name: "robots", content: "noindex" };

/** Shortens text to a search-result description without cutting a word in half. */
export function excerpt(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

export function pageSeo({
  title,
  description,
  path,
  image = platformCover,
  type = "website",
  noindex = false,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: "website" | "article" | "profile";
  noindex?: boolean;
}) {
  const url = absoluteUrl(path);
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: type },
      { property: "og:url", content: url },
      { property: "og:image", content: absoluteUrl(image) },
      { name: "twitter:card", content: "summary_large_image" },
      ...(noindex ? [NOINDEX] : []),
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
