import { LANGUAGES } from "@/lib/languages";

interface Props {
  value: string;
  onChange: (code: string) => void;
  label?: string;
}

export function LanguageSelector({ value, onChange, label }: Props) {
  return (
    <label className="block">
      {label && (
        <span className="mb-2 block text-sm font-medium text-foreground/80">{label}</span>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-border bg-card px-4 py-3 text-base text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
        aria-label={label ?? "Language"}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.nativeName} — {l.name}
          </option>
        ))}
      </select>
    </label>
  );
}
