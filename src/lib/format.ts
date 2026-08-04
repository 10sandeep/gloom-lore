export function compactNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

export function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86_400_000);
  if (d < 1) return "today";
  if (d === 1) return "yesterday";
  if (d < 30) return `${d} days ago`;
  const m = Math.floor(d / 30);
  return m < 12 ? `${m} month${m > 1 ? "s" : ""} ago` : `${Math.floor(m / 12)}y ago`;
}

export const REACTIONS = [
  { key: "terrifying", emoji: "😨", label: "Terrifying" },
  { key: "nightmare_fuel", emoji: "😱", label: "Nightmare Fuel" },
  { key: "creepy", emoji: "🕯", label: "Creepy" },
  { key: "disturbing", emoji: "💀", label: "Disturbing" },
  { key: "loved", emoji: "❤️", label: "Loved It" },
] as const;

export type ReactionKey = (typeof REACTIONS)[number]["key"];
