import { Link } from "@tanstack/react-router";
import galpalipiLogo from "@/assets/galpalipi.png";
import { useT } from "@/hooks/use-language";

export function Footer() {
  const t = useT();

  const COLUMNS = [
    {
      title: t.footer.exploreTitle,
      links: [
        { label: t.footer.categories, to: "/discover" },
        { label: t.footer.trueEncounters, to: "/true-encounters" },
        { label: t.nav.blogs, to: "/blogs" },
        { label: t.footer.writers, to: "/writers" },
        { label: t.footer.community, to: "/community" },
      ],
    },
    {
      title: t.footer.writeTitle,
      links: [
        { label: t.footer.startStory, to: "/write" },
        { label: t.footer.submitExperience, to: "/submit" },
        { label: t.footer.guidelines, to: "/guidelines" },
        { label: t.footer.writerDashboard, to: "/dashboard" },
      ],
    },
    {
      title: t.footer.legalTitle,
      links: [
        { label: t.footer.privacy, to: "/guidelines" },
        { label: t.footer.terms, to: "/guidelines" },
        { label: t.footer.contentPolicy, to: "/guidelines" },
        { label: t.footer.copyright, to: "/guidelines" },
      ],
    },
  ];

  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <div className="inline-flex items-center gap-0">
            <img src={galpalipiLogo} alt="Galpalipi" className="block h-9 w-auto shrink-0 translate-y-1" />
            <span className="-ml-2 font-display text-xl font-bold tracking-[0.04em] lowercase text-accent">Galpalipi</span>
          </div>
          <p className="mt-4 max-w-xs font-display text-2xl leading-snug text-muted-foreground italic">
            {t.footer.tagline}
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
          <p>{t.footer.copy(new Date().getFullYear())}</p>
          <p className="tracking-[0.2em] uppercase">{t.footer.readResponsibly}</p>
        </div>
      </div>
    </footer>
  );
}
