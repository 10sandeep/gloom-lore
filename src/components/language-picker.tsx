import { Globe } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useLanguage, useT, type LangCode } from "@/hooks/use-language";
import { cn } from "@/lib/utils";

export function LanguagePicker() {
  const { lang, setLang, current, LANGUAGES } = useLanguage();
  const t = useT();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Language preference"
          className="gap-1.5 px-2.5 text-xs font-semibold tracking-wide"
        >
          <Globe className="size-4 shrink-0" />
          {/* Show 2-letter code on small screens, full native name on larger */}
          <span className="hidden sm:inline">{current.native}</span>
          <span className="sm:hidden">{lang === "all" ? "ALL" : lang.toUpperCase()}</span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-[11px] uppercase tracking-widest text-faint">
          {t.nav.readingLanguage}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {LANGUAGES.map((l) => (
          <DropdownMenuItem
            key={l.code}
            onClick={() => setLang(l.code as LangCode)}
            className={cn(
              "flex items-center gap-3 cursor-pointer",
              lang === l.code && "bg-primary/8 text-foreground font-semibold",
            )}
          >
            <span className="text-base leading-none">{l.flag}</span>
            <span className="flex-1">{l.label}</span>
            {/* Native script label */}
            {l.code !== "all" && (
              <span className="text-xs text-faint">{l.native}</span>
            )}
            {/* Active dot */}
            {lang === l.code && (
              <span className="ml-auto size-1.5 rounded-full bg-accent" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
