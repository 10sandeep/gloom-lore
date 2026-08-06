import { useEffect, useState } from "react";
import { getT } from "@/lib/translations";

export const LANGUAGES = [
  { code: "all", label: "All Languages",  native: "All",      flag: "🌐" },
  { code: "en",  label: "English",        native: "English",  flag: "🇬🇧" },
  { code: "hi",  label: "Hindi",          native: "हिंदी",    flag: "🇮🇳" },
  { code: "or",  label: "Odia",           native: "ଓଡ଼ିଆ",   flag: "🏛️" },
] as const;

export type LangCode = (typeof LANGUAGES)[number]["code"];

const STORAGE_KEY = "nocturne:lang";
const EVENT       = "nocturne:lang-change";

function read(): LangCode {
  if (typeof window === "undefined") return "all";
  return (localStorage.getItem(STORAGE_KEY) as LangCode) ?? "all";
}

export function useLanguage() {
  // Always start with "all" so SSR and client initial render match.
  // Read localStorage after mount to avoid hydration mismatches.
  const [lang, setLangState] = useState<LangCode>("all");

  const setLang = (code: LangCode) => {
    localStorage.setItem(STORAGE_KEY, code);
    window.dispatchEvent(new CustomEvent(EVENT, { detail: code }));
  };

  useEffect(() => {
    const stored = read();
    if (stored !== "all") setLangState(stored);
    const handler = (e: Event) => setLangState((e as CustomEvent<LangCode>).detail);
    window.addEventListener(EVENT, handler);
    return () => window.removeEventListener(EVENT, handler);
  }, []);

  const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
  const t = getT(lang);
  return { lang, setLang, current, LANGUAGES, t };
}

export function useT() {
  const { t } = useLanguage();
  return t;
}
