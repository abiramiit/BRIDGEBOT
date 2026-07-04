import { t as supabase } from "./client-DwDPkMke.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/lib/languages.ts
var LANGUAGES = [
	{
		code: "en",
		name: "English",
		nativeName: "English",
		bcp47: "en-US",
		voice: "alloy"
	},
	{
		code: "es",
		name: "Spanish",
		nativeName: "Español",
		bcp47: "es-ES",
		voice: "coral"
	},
	{
		code: "fr",
		name: "French",
		nativeName: "Français",
		bcp47: "fr-FR",
		voice: "shimmer"
	},
	{
		code: "hi",
		name: "Hindi",
		nativeName: "हिन्दी",
		bcp47: "hi-IN",
		voice: "sage"
	},
	{
		code: "ta",
		name: "Tamil",
		nativeName: "தமிழ்",
		bcp47: "ta-IN",
		voice: "verse"
	},
	{
		code: "te",
		name: "Telugu",
		nativeName: "తెలుగు",
		bcp47: "te-IN",
		voice: "ash"
	},
	{
		code: "bn",
		name: "Bengali",
		nativeName: "বাংলা",
		bcp47: "bn-IN",
		voice: "ballad"
	},
	{
		code: "tl",
		name: "Tagalog",
		nativeName: "Tagalog",
		bcp47: "fil-PH",
		voice: "echo"
	},
	{
		code: "zh",
		name: "Mandarin",
		nativeName: "中文",
		bcp47: "zh-CN",
		voice: "alloy"
	},
	{
		code: "ar",
		name: "Arabic",
		nativeName: "العربية",
		bcp47: "ar-SA",
		voice: "sage"
	}
];
function getBcp47(code) {
	return getLanguage(code)?.bcp47 ?? code;
}
function getLanguage(code) {
	return LANGUAGES.find((l) => l.code === code);
}
function getLanguageName(code) {
	return getLanguage(code)?.name ?? code;
}
//#endregion
//#region src/components/LanguageSelector.tsx
function LanguageSelector({ value, onChange, label }) {
	return /* @__PURE__ */ jsxs("label", {
		className: "block",
		children: [label && /* @__PURE__ */ jsx("span", {
			className: "mb-2 block text-sm font-medium text-foreground/80",
			children: label
		}), /* @__PURE__ */ jsx("select", {
			value,
			onChange: (e) => onChange(e.target.value),
			className: "w-full rounded-lg border border-border bg-card px-4 py-3 text-base text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30",
			"aria-label": label ?? "Language",
			children: LANGUAGES.map((l) => /* @__PURE__ */ jsxs("option", {
				value: l.code,
				children: [
					l.nativeName,
					" — ",
					l.name
				]
			}, l.code))
		})]
	});
}
//#endregion
//#region src/components/StatusIndicator.tsx
function StatusIndicator({ connected, latencyMs }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs backdrop-blur",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: `h-2 w-2 rounded-full ${connected ? "bg-primary animate-pulse" : "bg-destructive"}`,
				"aria-hidden": true
			}),
			/* @__PURE__ */ jsx("span", {
				className: "text-foreground/80",
				children: connected ? "Connected" : "Reconnecting…"
			}),
			latencyMs != null && /* @__PURE__ */ jsxs("span", {
				className: "text-foreground/50",
				children: [
					"· ",
					(latencyMs / 1e3).toFixed(1),
					"s"
				]
			})
		]
	});
}
//#endregion
//#region src/hooks/useSpeechSynthesis.ts
function useSpeechSynthesis() {
	const [isPlaying, setIsPlaying] = useState(false);
	const queueRef = useRef([]);
	const playingRef = useRef(false);
	useEffect(() => {
		const id = setInterval(() => {
			if (speechSynthesis.speaking && speechSynthesis.paused) speechSynthesis.resume();
		}, 5e3);
		return () => clearInterval(id);
	}, []);
	const playNext = useCallback(() => {
		if (playingRef.current) return;
		const next = queueRef.current.shift();
		if (!next) {
			setIsPlaying(false);
			return;
		}
		playingRef.current = true;
		setIsPlaying(true);
		speechSynthesis.cancel();
		const utter = new SpeechSynthesisUtterance(next.text);
		utter.lang = getBcp47(next.lang);
		utter.rate = 1;
		utter.pitch = 1;
		utter.volume = 1;
		utter.onend = () => {
			playingRef.current = false;
			playNext();
		};
		utter.onerror = () => {
			playingRef.current = false;
			playNext();
		};
		speechSynthesis.speak(utter);
	}, []);
	return {
		isPlaying,
		speak: useCallback((text, lang) => {
			queueRef.current = [{
				text,
				lang
			}];
			if (playingRef.current) {
				speechSynthesis.cancel();
				playingRef.current = false;
			}
			playNext();
		}, [playNext])
	};
}
//#endregion
//#region src/hooks/useRoomChannel.ts
function useRoomChannel(roomId, myRole, myLanguage, onTranslation) {
	const [connected, setConnected] = useState(false);
	const [members, setMembers] = useState([]);
	const [adminStatus, setAdminStatus] = useState("idle");
	const channelRef = useRef(null);
	const subscribedRef = useRef(false);
	const onTranslationRef = useRef(onTranslation);
	onTranslationRef.current = onTranslation;
	const myLanguageRef = useRef(myLanguage);
	myLanguageRef.current = myLanguage;
	const myRoleRef = useRef(myRole);
	myRoleRef.current = myRole;
	useEffect(() => {
		if (!subscribedRef.current || !channelRef.current) return;
		channelRef.current.track({
			role: myRole,
			language: myLanguage
		});
	}, [myLanguage, myRole]);
	useEffect(() => {
		if (!roomId) return;
		const presenceKey = `${myRole}-${Math.random().toString(36).slice(2)}`;
		const channelName = `room:${roomId}`;
		console.log(`[RoomChannel] Creating channel "${channelName}" as ${myRole}`);
		const channel = supabase.channel(channelName, { config: {
			broadcast: { self: true },
			presence: { key: presenceKey }
		} });
		channelRef.current = channel;
		subscribedRef.current = false;
		const syncMembers = () => {
			const state = channel.presenceState();
			const list = [];
			for (const [key, presences] of Object.entries(state)) {
				const p = presences[0];
				if (p) list.push({
					id: key,
					role: p.role,
					language: p.language
				});
			}
			setMembers(list);
		};
		channel.on("presence", { event: "sync" }, syncMembers);
		channel.on("presence", { event: "join" }, syncMembers);
		channel.on("presence", { event: "leave" }, syncMembers);
		console.log(`[RoomChannel] Registering broadcast listener on "${channelName}"`);
		channel.on("broadcast", { event: "translation" }, (msg) => {
			const payload = msg.payload;
			console.log(`[RoomChannel] Broadcast RECEIVED "${channelName}": targetLang=${payload.targetLang} myLang=${myLanguageRef.current} match=${payload.targetLang === myLanguageRef.current}`);
			if (payload.targetLang === myLanguageRef.current) onTranslationRef.current(payload);
		});
		channel.on("broadcast", { event: "admin_status" }, (msg) => {
			setAdminStatus(msg.payload.status);
		});
		channel.subscribe(async (status) => {
			console.log(`[RoomChannel] Status "${channelName}": ${status}`);
			if (status === "SUBSCRIBED") {
				subscribedRef.current = true;
				setConnected(true);
				await channel.track({
					role: myRoleRef.current,
					language: myLanguageRef.current
				});
			} else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
				subscribedRef.current = false;
				setConnected(false);
			}
		});
		return () => {
			console.log(`[RoomChannel] Removing channel "${channelName}"`);
			subscribedRef.current = false;
			channelRef.current = null;
			setConnected(false);
			setMembers([]);
			setAdminStatus("idle");
			supabase.removeChannel(channel);
		};
	}, [roomId, myRole]);
	const broadcastTranslation = useCallback(async (targetLang, text) => {
		const ch = channelRef.current;
		if (!ch) {
			console.warn("[RoomChannel] broadcastTranslation called but channel is null");
			return;
		}
		console.log(`[RoomChannel] Sending translation targetLang=${targetLang} text="${text}"`);
		const result = await ch.send({
			type: "broadcast",
			event: "translation",
			payload: {
				targetLang,
				text
			}
		});
		console.log(`[RoomChannel] Send result:`, result);
	}, []);
	return {
		connected,
		members,
		adminStatus,
		broadcastAdminStatus: useCallback((status) => {
			channelRef.current?.send({
				type: "broadcast",
				event: "admin_status",
				payload: { status }
			});
			setAdminStatus(status);
		}, []),
		broadcastTranslation
	};
}
//#endregion
export { LANGUAGES as a, LanguageSelector as i, useSpeechSynthesis as n, getBcp47 as o, StatusIndicator as r, getLanguageName as s, useRoomChannel as t };
