import { LANGUAGES } from "@/lib/languages";

interface Props {
  value: string[];
  onChange: (codes: string[]) => void;
  exclude?: string;
}

export function MultiLanguageSelector({ value, onChange, exclude }: Props) {
  const toggle = (code: string) => {
    if (value.includes(code)) onChange(value.filter((c) => c !== code));
    else onChange([...value, code]);
  };
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {LANGUAGES.filter((l) => l.code !== exclude).map((l) => {
        const on = value.includes(l.code);
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => toggle(l.code)}
            className={`rounded-lg border px-3 py-2 text-left text-sm transition ${
              on
                ? "border-primary bg-primary/20 text-primary-foreground"
                : "border-border bg-card text-foreground/80 hover:border-primary/50"
            }`}
          >
            <div className="font-medium">{l.nativeName}</div>
            <div className="text-xs opacity-70">{l.name}</div>
          </button>
        );
      })}
    </div>
  );
}
