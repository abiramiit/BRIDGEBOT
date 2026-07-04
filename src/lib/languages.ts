export interface Language {
  code: string;
  name: string;
  nativeName: string;
  bcp47: string;
  bcp47Fallbacks: string[];
}

export const LANGUAGES: Language[] = [
  { code: "en", name: "English",  nativeName: "English",  bcp47: "en-US",  bcp47Fallbacks: ["en-GB", "en-AU", "en"] },
  { code: "es", name: "Spanish",  nativeName: "Español",  bcp47: "es-ES",  bcp47Fallbacks: ["es-US", "es-MX", "es"] },
  { code: "fr", name: "French",   nativeName: "Français", bcp47: "fr-FR",  bcp47Fallbacks: ["fr-CA", "fr"] },
  { code: "hi", name: "Hindi",    nativeName: "हिन्दी",    bcp47: "hi-IN",  bcp47Fallbacks: ["hi"] },
  { code: "ta", name: "Tamil",    nativeName: "தமிழ்",     bcp47: "ta-IN",  bcp47Fallbacks: ["ta-LK", "ta"] },
  { code: "te", name: "Telugu",   nativeName: "తెలుగు",    bcp47: "te-IN",  bcp47Fallbacks: ["te"] },
  { code: "bn", name: "Bengali",  nativeName: "বাংলা",     bcp47: "bn-IN",  bcp47Fallbacks: ["bn-BD", "bn"] },
  { code: "tl", name: "Tagalog",  nativeName: "Tagalog",  bcp47: "fil-PH", bcp47Fallbacks: ["tl-PH", "tl", "fil"] },
  { code: "zh", name: "Mandarin", nativeName: "中文",       bcp47: "zh-CN",  bcp47Fallbacks: ["zh-TW", "zh-HK", "zh"] },
];

export function getBcp47(code: string): string {
  return getLanguage(code)?.bcp47 ?? code;
}

export function getBcp47Fallbacks(code: string): string[] {
  const lang = getLanguage(code);
  if (!lang) return [code];
  return [lang.bcp47, ...lang.bcp47Fallbacks];
}

export function getLanguage(code: string): Language | undefined {
  return LANGUAGES.find((l) => l.code === code);
}

export function getLanguageName(code: string): string {
  return getLanguage(code)?.name ?? code;
}
