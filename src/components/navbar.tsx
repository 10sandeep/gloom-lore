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
import { supabase } from "@/integrations/supabase/client";
import { SearchDialog } from "@/components/search-dialog";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/discover", label: "Discover" },
  { to: "/true-encounters", label: "True Encounters" },
  { to: "/series", label: "Series" },
  { to: "/writers", label: "Writers" },
  { to: "/community", label: "Community" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const router = useRouter();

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
              scrolled ? "glass shadow-lg" : "border border-transparent",
            )}
          >
            <Link to="/" className="flex items-center gap-2.5">
              <span className="inline-block size-1.5 rounded-full bg-accent animate-flicker" />
              <span className="font-display text-xl tracking-[0.22em] uppercase">Nocturne</span>
            </Link>

            <div className="hidden items-center gap-7 lg:flex">
              {LINKS.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className="text-[13px] tracking-wide text-muted-foreground transition-colors hover:text-foreground"
                  activeProps={{ className: "text-foreground" }}
                  activeOptions={{ exact: l.to === "/" }}
                >
                  {l.label}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <Button variant="ghost" size="icon" aria-label="Search" onClick={() => setSearchOpen(true)}>
                <Search />
              </Button>

              {user ? (
                <>
                  <Button variant="ghost" size="icon" aria-label="Notifications" asChild>
                    <Link to="/notifications">
                      <Bell />
                    </Link>
                  </Button>
                  <Button variant="hero" size="sm" className="hidden sm:inline-flex" asChild>
                    <Link to="/write">
                      <PenLine /> Write
                    </Link>
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="ml-1 cursor-pointer" aria-label="Account menu">
                        <Avatar className="size-8 border border-border">
                          <AvatarFallback className="bg-elevated text-xs">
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
                          <BookMarked className="mr-2 size-4" /> Library
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/dashboard">
                          <LayoutDashboard className="mr-2 size-4" /> Writer dashboard
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={signOut}>
                        <LogOut className="mr-2 size-4" /> Sign out
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : (
                <>
                  <Button variant="ghost" size="sm" asChild>
                    <Link to="/auth">Sign In</Link>
                  </Button>
                  <Button variant="hero" size="sm" className="hidden sm:inline-flex" asChild>
                    <Link to="/auth" search={{ mode: "signup" }}>
                      Start Writing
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
