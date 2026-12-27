import type { StoryType } from "@/lib/data";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function StoryTypeSelect({
  value,
  onChange,
  chapterCount,
}: {
  value: StoryType;
  onChange: (v: StoryType) => void;
  chapterCount: number;
}) {
  return (
    <div>
      <Label htmlFor="story-type">Type</Label>
      <Select value={value} onValueChange={(v) => onChange(v as StoryType)}>
        <SelectTrigger id="story-type" className="mt-2">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="fiction">Fiction</SelectItem>
          <SelectItem value="true_experience">True encounter</SelectItem>
          {/* A blog is a single piece of writing, so extra chapters would be hidden */}
          <SelectItem value="blog" disabled={chapterCount > 1}>
            Blog — any experience
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
