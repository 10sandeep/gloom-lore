import banyan from "@/assets/cover-banyan.jpg";
import train from "@/assets/cover-train.jpg";
import hostel from "@/assets/cover-hostel.jpg";
import forest from "@/assets/cover-forest.jpg";
import village from "@/assets/cover-village.jpg";
import platform from "@/assets/hero-platform.jpg";

export const COVERS: Record<string, string> = {
  banyan,
  train,
  hostel,
  forest,
  village,
  platform,
};

export function coverFor(key?: string | null): string {
  return (key && COVERS[key]) || platform;
}

export { platform as heroImage };
