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
            className={`relative rounded-lg border px-3 py-2 text-left text-sm transition-all ${
              on
                ? "border-primary bg-primary text-primary-foreground shadow-md"
                : "border-border bg-card text-foreground hover:border-primary hover:bg-primary/10"
            }`}
          >
            {on && (
              <span className="absolute right-2 top-2 text-[10px] font-bold">✓</span>
            )}
            <div className="font-semibold">{l.nativeName}</div>
            <div className={`text-xs ${on ? "opacity-80" : "opacity-60"}`}>{l.name}</div>
          </button>
        );
      })}
    </div>
  );
}
