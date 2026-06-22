import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getLanguageName } from "./languages";

async function translateText(
  apiKey: string,
  transcript: string,
  sourceLang: string,
  targetLang: string,
): Promise<string> {
  const prompt = `You are a safety-critical industrial translation engine. Translate from ${getLanguageName(sourceLang)} to ${getLanguageName(targetLang)}. Rules: 1) Preserve safety urgency and intent exactly. 2) Use industrial worksite vocabulary. 3) Return ONLY the translated text, no explanation, no quotes.\n\n${transcript}`;

  // Try models in order until one succeeds
  const models = [
    "gemini-1.5-flash",
    "gemini-1.5-flash-8b",
    "gemini-2.0-flash-lite",
  ];

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        },
      );
      if (res.status === 429 || res.status === 403) continue; // try next model
      if (!res.ok) throw new Error(`Translation failed (${res.status}): ${await res.text().catch(() => "")}`);
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = (json.candidates?.[0]?.content?.parts?.[0]?.text ?? "").trim();
      if (text) return text;
    } catch (e) {
      if (models.indexOf(model) === models.length - 1) throw e;
    }
  }
  throw new Error("All translation models quota exceeded. Please add billing to your Gemini project at https://console.cloud.google.com/billing");
}

async function broadcast(
  supabaseUrl: string,
  serviceKey: string,
  topic: string,
  event: string,
  payload: unknown,
) {
  const res = await fetch(`${supabaseUrl}/realtime/v1/api/broadcast`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    },
    body: JSON.stringify({ messages: [{ topic, event, payload }] }),
  });
  if (!res.ok) {
    console.error("Realtime broadcast failed", res.status, await res.text().catch(() => ""));
  }
}

const InputSchema = z.object({
  roomId: z.string().uuid(),
  transcript: z.string().min(1),
  sourceLang: z.string().min(2).max(8),
  targetLangs: z.array(z.string().min(2).max(8)).min(1).max(10),
});

export const translateAndBroadcast = createServerFn({ method: "POST" })
  .validator((data: unknown) => InputSchema.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env.GEMINI_API_KEY;
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY missing");
    if (!supabaseUrl || !serviceKey) throw new Error("Supabase env missing");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const topic = `room:${data.roomId}`;
    const t0 = Date.now();

    const results = await Promise.allSettled(
      data.targetLangs.map(async (targetLang) => {
        const start = Date.now();
        const translated =
          targetLang === data.sourceLang
            ? data.transcript
            : await translateText(apiKey, data.transcript, data.sourceLang, targetLang);
        const latency = Date.now() - start;

        await broadcast(supabaseUrl, serviceKey, topic, "translation", {
          targetLang,
          text: translated,
        });

        await supabaseAdmin.from("translation_logs").insert({
          room_id: data.roomId,
          source_lang: data.sourceLang,
          target_lang: targetLang,
          transcript_snippet: data.transcript.slice(0, 200),
          translation_snippet: translated.slice(0, 200),
          latency_ms: latency,
        });

        return { targetLang, latency };
      }),
    );

    const totalMs = Date.now() - t0;
    const ok = results.filter((r) => r.status === "fulfilled").length;
    const failed = results
      .filter((r): r is PromiseRejectedResult => r.status === "rejected")
      .map((r) => String(r.reason?.message ?? r.reason));

    return { transcript: data.transcript, totalMs, ok, failed };
  });
