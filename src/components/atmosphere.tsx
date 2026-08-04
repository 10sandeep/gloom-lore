import { cn } from "@/lib/utils";

/** Ambient fog + grain layer used behind hero and section blocks. */
export function Atmosphere({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      <div className="animate-drift absolute -inset-x-1/4 top-1/3 h-[60vh] bg-[radial-gradient(ellipse_at_center,oklch(0.42_0.05_25/0.18),transparent_65%)] blur-3xl" />
      <div className="animate-drift absolute -inset-x-1/3 bottom-0 h-[45vh] bg-[radial-gradient(ellipse_at_center,oklch(0.5_0.02_260/0.12),transparent_70%)] blur-3xl [animation-delay:-12s]" />
    </div>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="font-display text-3xl leading-none sm:text-4xl md:text-5xl">{title}</h2>
        {subtitle && <p className="mt-3 max-w-xl text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
