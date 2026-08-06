import banyan from "@/assets/cover-banyan.jpg";
import train from "@/assets/cover-train.jpg";
import hostel from "@/assets/cover-hostel.jpg";
import forest from "@/assets/cover-forest.jpg";
import village from "@/assets/cover-village.jpg";
import platform from "@/assets/hero-platform.jpg";
import heroIllustration from "@/assets/hero.png";

export const COVERS: Record<string, string> = {
  banyan,
  train,
  hostel,
  forest,
  village,
  platform,
};

export function coverFor(key?: string | null): string {
  if (!key) return platform;
  if (key.startsWith("http")) return key; // uploaded storage URL
  return COVERS[key] || platform;
}

export { heroIllustration as heroImage };
