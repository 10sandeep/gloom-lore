import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function EmptyState({
  title,
  line,
  ctaLabel,
  ctaTo,
}: {
  title: string;
  line: string;
  ctaLabel?: string;
  ctaTo?: string;
}) {
  return (
    <div className="grain relative overflow-hidden rounded-lg border border-border bg-card px-6 py-20 text-center">
      <h3 className="font-display text-3xl">{title}</h3>
      <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">{line}</p>
      {ctaLabel && ctaTo && (
        <Button variant="veil" size="lg" className="mt-7" asChild>
          <Link to={ctaTo}>{ctaLabel}</Link>
        </Button>
      )}
    </div>
  );
}
