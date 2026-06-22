// Supported languages for BridgeBot. Voices map to OpenAI gpt-4o-mini-tts voice names.
// All voices work across languages — the model handles the accent from text.

export interface Language {
  code: string;
  name: string;
  nativeName: string;
  bcp47: string;
  voice: "alloy" | "ash" | "ballad" | "coral" | "echo" | "sage" | "shimmer" | "verse";
}

export const LANGUAGES: Language[] = [
  { code: "en", name: "English",  nativeName: "English",    bcp47: "en-US", voice: "alloy" },
  { code: "es", name: "Spanish",  nativeName: "Español",    bcp47: "es-ES", voice: "coral" },
  { code: "fr", name: "French",   nativeName: "Français",   bcp47: "fr-FR", voice: "shimmer" },
  { code: "hi", name: "Hindi",    nativeName: "हिन्दी",      bcp47: "hi-IN", voice: "sage" },
  { code: "ta", name: "Tamil",    nativeName: "தமிழ்",       bcp47: "ta-IN", voice: "verse" },
  { code: "te", name: "Telugu",   nativeName: "తెలుగు",      bcp47: "te-IN", voice: "ash" },
  { code: "bn", name: "Bengali",  nativeName: "বাংলা",       bcp47: "bn-IN", voice: "ballad" },
  { code: "tl", name: "Tagalog",  nativeName: "Tagalog",    bcp47: "fil-PH", voice: "echo" },
  { code: "zh", name: "Mandarin", nativeName: "中文",         bcp47: "zh-CN", voice: "alloy" },
  { code: "ar", name: "Arabic",   nativeName: "العربية",     bcp47: "ar-SA", voice: "sage" },
];

export function getBcp47(code: string): string {
  return getLanguage(code)?.bcp47 ?? code;
}

export function getLanguage(code: string): Language | undefined {
  return LANGUAGES.find((l) => l.code === code);
}

export function getLanguageName(code: string): string {
  return getLanguage(code)?.name ?? code;
}
