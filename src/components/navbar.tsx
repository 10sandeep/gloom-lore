import { useEffect, useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { Bell, PenLine, Search, User2, LogOut, BookMarked, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useAuth, useProfile } from "@/hooks/use-auth";
import { useT } from "@/hooks/use-language";
import { supabase } from "@/integrations/supabase/client";
import { SearchDialog } from "@/components/search-dialog";
import { LanguagePicker } from "@/components/language-picker";
import galpalipiLogo from "@/assets/galpalipi.png";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const router = useRouter();
  const t = useT();

  const LINKS = [
    { to: "/", label: t.nav.home },
    { to: "/discover", label: t.nav.discover },
    { to: "/true-encounters", label: t.nav.trueEncounters },
    { to: "/blogs", label: t.nav.blogs },
    { to: "/series", label: t.nav.series },
    { to: "/writers", label: t.nav.writers },
    { to: "/community", label: t.nav.community },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    router.navigate({ to: "/" });
  };

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-500",
          scrolled ? "py-2" : "py-4",
        )}
      >
        <div className="mx-auto max-w-7xl px-4">
          <nav
            className={cn(
              "flex h-14 items-center justify-between rounded-full px-4 transition-all duration-500 sm:px-6",
              scrolled
                ? "glass shadow-lg"
                : "border border-white/10 bg-black/35 backdrop-blur-md",
            )}
          >
            <Link to="/" className="inline-flex shrink-0 items-center gap-0">
              <img src={galpalipiLogo} alt="Galpalipi" className="block h-9 w-auto shrink-0 translate-y-1" />
              <span className="-ml-2 hidden font-display text-xl font-bold tracking-[0.04em] lowercase text-accent sm:inline lg:hidden xl:inline">Galpalipi</span>
            </Link>

            <div className="hidden items-center gap-4 lg:flex xl:gap-7">
              {LINKS.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className={cn(
                    "haunt-hover relative whitespace-nowrap text-[13px] xl:text-[15px] font-medium tracking-wide transition-colors duration-300",
                    scrolled
                      ? "text-muted-foreground hover:text-foreground"
                      : "text-white/75 hover:text-white",
                  )}
                  activeProps={{
                    className: cn(
                      "after:absolute after:-bottom-1 after:left-0 after:right-0 after:h-px after:bg-gradient-to-r after:from-transparent after:via-accent after:to-transparent",
                      scrolled ? "text-foreground" : "text-white",
                    ),
                  }}
                  activeOptions={{ exact: l.to === "/" }}
                >
                  {l.label}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1.5">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Search"
                className={cn(!scrolled && "text-white hover:bg-white/10")}
                onClick={() => setSearchOpen(true)}
              >
                <Search />
              </Button>
              <LanguagePicker />

              {user ? (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Notifications"
                    className={cn(!scrolled && "text-white hover:bg-white/10")}
                    asChild
                  >
                    <Link to="/notifications">
                      <Bell />
                    </Link>
                  </Button>
                  <Button variant="hero" size="sm" className="hidden sm:inline-flex" asChild>
                    <Link to="/write">
                      <PenLine /> {t.nav.write}
                    </Link>
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="ml-1 cursor-pointer" aria-label="Account menu">
                        <Avatar className={cn("size-8 border", scrolled ? "border-border" : "border-white/30")}>
                          <AvatarFallback className={cn("text-xs", scrolled ? "bg-elevated" : "bg-white/15 text-white")}>
                            {(profile?.display_name ?? "R").slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuLabel className="font-normal">
                        <p className="text-sm">{profile?.display_name ?? "Reader"}</p>
                        <p className="text-xs text-faint">@{profile?.username ?? "—"}</p>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {profile?.username && (
                        <DropdownMenuItem asChild>
                          <Link to="/u/$username" params={{ username: profile.username }}>
                            <User2 className="mr-2 size-4" /> My profile
                          </Link>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem asChild>
                        <Link to="/library">
                          <BookMarked className="mr-2 size-4" /> {t.nav.library}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/dashboard">
                          <LayoutDashboard className="mr-2 size-4" /> {t.nav.dashboard}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={signOut}>
                        <LogOut className="mr-2 size-4" /> {t.nav.signOut}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(!scrolled && "text-white hover:bg-white/10")}
                    asChild
                  >
                    <Link to="/auth">{t.nav.signIn}</Link>
                  </Button>
                  <Button variant="hero" size="sm" className="hidden sm:inline-flex" asChild>
                    <Link to="/auth" search={{ mode: "signup" }}>
                      {t.nav.write}
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
