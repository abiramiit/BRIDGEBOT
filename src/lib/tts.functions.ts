import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const TtsSchema = z.object({
  text: z.string().min(1).max(500),
  bcp47: z.string().min(2).max(10),
});

export const fetchTts = createServerFn({ method: "POST" })
  .validator((data: unknown) => TtsSchema.parse(data))
  .handler(async ({ data }) => {
    const url =
      `https://translate.googleapis.com/translate_tts` +
      `?client=gtx&tl=${encodeURIComponent(data.bcp47)}&q=${encodeURIComponent(data.text)}&ie=UTF-8`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0",
        "Referer": "https://translate.google.com/",
      },
    });

    if (!res.ok) throw new Error(`TTS fetch failed: ${res.status}`);

    const buffer = await res.arrayBuffer();
    const base64 = Buffer.from(buffer).toString("base64");
    return { base64, mimeType: "audio/mpeg" };
  });
