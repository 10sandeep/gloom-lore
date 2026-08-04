import { Link } from "@tanstack/react-router";

const COLUMNS = [
  {
    title: "Explore",
    links: [
      { label: "Categories", to: "/discover" },
      { label: "True Encounters", to: "/true-encounters" },
      { label: "Writers", to: "/writers" },
      { label: "Community", to: "/community" },
    ],
  },
  {
    title: "Write",
    links: [
      { label: "Start a story", to: "/write" },
      { label: "Submit an experience", to: "/submit" },
      { label: "Guidelines", to: "/guidelines" },
      { label: "Writer dashboard", to: "/dashboard" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", to: "/guidelines" },
      { label: "Terms", to: "/guidelines" },
      { label: "Content policy", to: "/guidelines" },
      { label: "Copyright", to: "/guidelines" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-block size-1.5 rounded-full bg-accent" />
            <span className="font-display text-xl tracking-[0.22em] uppercase">Nocturne</span>
          </div>
          <p className="mt-4 max-w-xs font-display text-2xl leading-snug text-muted-foreground italic">
            Stories live longer in the dark.
          </p>
        </div>
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <p className="eyebrow">{c.title}</p>
            <ul className="mt-5 space-y-3">
              {c.links.map((l) => (
                <li key={l.label}>
                  <Link
                    to={l.to}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-faint sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Nocturne. Every story belongs to the person who lived it.</p>
          <p className="tracking-[0.2em] uppercase">Read responsibly · 16+</p>
        </div>
      </div>
    </footer>
  );
}
