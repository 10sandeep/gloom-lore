import { Link } from "@tanstack/react-router";
import { coverFor } from "@/lib/covers";

type Category = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  image_key: string | null;
};

export function CategoryGrid({ categories }: { categories: Category[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
      {categories.map((c) => (
        <Link
          key={c.id}
          to="/discover"
          search={{ category: c.slug }}
          className="group grain relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-card"
        >
          <img
            src={coverFor(c.image_key)}
            alt=""
            loading="lazy"
            width={1024}
            height={1280}
            className="absolute inset-0 size-full object-cover opacity-40 transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 group-hover:opacity-65"
          />
          <div className="card-veil absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 p-4">
            <h3 className="font-display text-lg leading-tight sm:text-xl">{c.name}</h3>
            <p className="mt-1 line-clamp-2 text-[11px] text-faint transition-colors group-hover:text-muted-foreground">
              {c.description}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}
