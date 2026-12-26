import { LANGUAGES, type LangCode } from "@/hooks/use-language";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type StoryLanguage = Exclude<LangCode, "all">;

export function StoryLanguageSelect({
  value,
  onChange,
}: {
  value: StoryLanguage;
  onChange: (v: StoryLanguage) => void;
}) {
  return (
    <div>
      <Label htmlFor="story-language">Story language</Label>
      <Select value={value} onValueChange={(v) => onChange(v as StoryLanguage)}>
        <SelectTrigger id="story-language" className="mt-2">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {LANGUAGES.filter((l) => l.code !== "all").map((l) => (
            <SelectItem key={l.code} value={l.code}>
              {l.native}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
