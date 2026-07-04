import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

async function translateText(
  transcript: string,
  sourceLang: string,
  targetLang: string,
): Promise<string> {
  if (sourceLang === targetLang) return transcript;

  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(transcript)}&langpair=${sourceLang}|${targetLang}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Translation request failed (${res.status})`);

  const json = (await res.json()) as {
    responseStatus: number;
    responseData?: { translatedText?: string };
    responseDetails?: string;
  };

  if (json.responseStatus !== 200) {
    throw new Error(`Translation failed: ${json.responseDetails ?? json.responseStatus}`);
  }

  const text = json.responseData?.translatedText?.trim();
  if (!text) throw new Error("Empty translation response");
  return text;
}

const InputSchema = z.object({
  roomId: z.string(),
  transcript: z.string().min(1),
  sourceLang: z.string().min(2).max(8),
  targetLangs: z.array(z.string().min(2).max(8)).min(1).max(10),
});

export const translateAndBroadcast = createServerFn({ method: "POST" })
  .validator((data: unknown) => InputSchema.parse(data))
  .handler(async ({ data }) => {
    const t0 = Date.now();

    const results = await Promise.allSettled(
      data.targetLangs.map(async (targetLang) => {
        const translated = await translateText(data.transcript, data.sourceLang, targetLang);
        return { targetLang, text: translated };
      }),
    );

    const totalMs = Date.now() - t0;
    const translations = results
      .filter((r): r is PromiseFulfilledResult<{ targetLang: string; text: string }> => r.status === "fulfilled")
      .map((r) => r.value);
    const failed = results
      .filter((r): r is PromiseRejectedResult => r.status === "rejected")
      .map((r) => String(r.reason?.message ?? r.reason));

    return { transcript: data.transcript, totalMs, translations, failed };
  });

const SingleSchema = z.object({
  transcript: z.string().min(1),
  sourceLang: z.string().min(2).max(8),
  targetLang: z.string().min(2).max(8),
});

export const translateSingle = createServerFn({ method: "POST" })
  .validator((data: unknown) => SingleSchema.parse(data))
  .handler(async ({ data }) => {
    const text = await translateText(data.transcript, data.sourceLang, data.targetLang);
    return { text, targetLang: data.targetLang };
  });
