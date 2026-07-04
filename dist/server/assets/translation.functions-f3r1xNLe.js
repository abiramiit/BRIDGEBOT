import { i as createServerFn } from "./esm-Dova13aH.js";
import { t as createServerRpc } from "./createServerRpc-WJgk8O8C.js";
import { z } from "zod";
//#region src/lib/translation.functions.ts?tss-serverfn-split
async function translateText(transcript, sourceLang, targetLang) {
	if (sourceLang === targetLang) return transcript;
	const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(transcript)}&langpair=${sourceLang}|${targetLang}`;
	const res = await fetch(url);
	if (!res.ok) throw new Error(`Translation request failed (${res.status})`);
	const json = await res.json();
	if (json.responseStatus !== 200) throw new Error(`Translation failed: ${json.responseDetails ?? json.responseStatus}`);
	const text = json.responseData?.translatedText?.trim();
	if (!text) throw new Error("Empty translation response");
	return text;
}
var InputSchema = z.object({
	roomId: z.string(),
	transcript: z.string().min(1),
	sourceLang: z.string().min(2).max(8),
	targetLangs: z.array(z.string().min(2).max(8)).min(1).max(10)
});
var translateAndBroadcast_createServerFn_handler = createServerRpc({
	id: "f7df26b6184a321f9951aa66dd7fb0d1266cd812525ad6a79d322324ab4352f6",
	name: "translateAndBroadcast",
	filename: "src/lib/translation.functions.ts"
}, (opts) => translateAndBroadcast.__executeServer(opts));
var translateAndBroadcast = createServerFn({ method: "POST" }).validator((data) => InputSchema.parse(data)).handler(translateAndBroadcast_createServerFn_handler, async ({ data }) => {
	const t0 = Date.now();
	const results = await Promise.allSettled(data.targetLangs.map(async (targetLang) => {
		return {
			targetLang,
			text: await translateText(data.transcript, data.sourceLang, targetLang)
		};
	}));
	const totalMs = Date.now() - t0;
	const translations = results.filter((r) => r.status === "fulfilled").map((r) => r.value);
	const failed = results.filter((r) => r.status === "rejected").map((r) => String(r.reason?.message ?? r.reason));
	return {
		transcript: data.transcript,
		totalMs,
		translations,
		failed
	};
});
//#endregion
export { translateAndBroadcast_createServerFn_handler };
