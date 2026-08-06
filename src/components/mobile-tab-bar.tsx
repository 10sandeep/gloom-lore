import { Link } from "@tanstack/react-router";
import { Compass, Home, Library, PenLine, User2 } from "lucide-react";
import { useT } from "@/hooks/use-language";

export function MobileTabBar() {
  const t = useT();
  const TABS = [
    { to: "/", label: t.mobile.home, icon: Home, exact: true },
    { to: "/discover", label: t.mobile.discover, icon: Compass, exact: false },
    { to: "/write", label: t.mobile.write, icon: PenLine, exact: false },
    { to: "/library", label: t.mobile.library, icon: Library, exact: false },
    { to: "/dashboard", label: t.mobile.profile, icon: User2, exact: false },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 lg:hidden">
      <div className="glass grid grid-cols-5 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {TABS.map((t) => (
          <Link
            key={t.to}
            to={t.to}
            activeOptions={{ exact: t.exact }}
            className="flex flex-col items-center gap-1 py-1 text-[10px] tracking-wider text-faint uppercase"
            activeProps={{ className: "text-foreground" }}
          >
            <t.icon className="size-[18px]" />
            {t.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
