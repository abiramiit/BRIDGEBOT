import { i as createServerFn } from "./esm-Dova13aH.js";
import { a as useServerFn, i as createSsrRpc, r as getRoomById } from "./rooms.functions-BQeBHAD0.js";
import { t as Route } from "./supervisor._roomId-DHk0zjf1.js";
import { a as LANGUAGES, i as LanguageSelector, n as useSpeechSynthesis, o as getBcp47, r as StatusIndicator, s as getLanguageName, t as useRoomChannel } from "./useRoomChannel-DMwZkx3H.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { jsx, jsxs } from "react/jsx-runtime";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Mic, MicOff, QrCode, Users, Volume2, X } from "lucide-react";
import QRCode from "qrcode";
//#region src/components/MultiLanguageSelector.tsx
function MultiLanguageSelector({ value, onChange, exclude }) {
	const toggle = (code) => {
		if (value.includes(code)) onChange(value.filter((c) => c !== code));
		else onChange([...value, code]);
	};
	return /* @__PURE__ */ jsx("div", {
		className: "grid grid-cols-2 gap-2 sm:grid-cols-3",
		children: LANGUAGES.filter((l) => l.code !== exclude).map((l) => {
			const on = value.includes(l.code);
			return /* @__PURE__ */ jsxs("button", {
				type: "button",
				onClick: () => toggle(l.code),
				className: `relative rounded-lg border px-3 py-2 text-left text-sm transition-all ${on ? "border-primary bg-primary text-primary-foreground shadow-md" : "border-border bg-card text-foreground hover:border-primary hover:bg-primary/10"}`,
				children: [
					on && /* @__PURE__ */ jsx("span", {
						className: "absolute right-2 top-2 text-[10px] font-bold",
						children: "✓"
					}),
					/* @__PURE__ */ jsx("div", {
						className: "font-semibold",
						children: l.nativeName
					}),
					/* @__PURE__ */ jsx("div", {
						className: `text-xs ${on ? "opacity-80" : "opacity-60"}`,
						children: l.name
					})
				]
			}, l.code);
		})
	});
}
//#endregion
//#region src/components/PushToTalkButton.tsx
function PushToTalkButton({ isRecording, isBusy, disabled, onStart, onStop }) {
	const handleTap = () => {
		if (disabled || isBusy) return;
		if (isRecording) onStop();
		else onStart();
	};
	const label = isBusy ? "Translating…" : isRecording ? "Tap to stop" : "Tap to speak";
	return /* @__PURE__ */ jsxs("div", {
		className: "flex flex-col items-center gap-4",
		children: [/* @__PURE__ */ jsxs("button", {
			type: "button",
			onClick: handleTap,
			disabled: disabled || isBusy,
			"aria-label": label,
			className: `relative flex h-40 w-40 select-none items-center justify-center rounded-full shadow-xl transition-all ${isRecording ? "scale-110 bg-destructive ring-8 ring-destructive/30" : isBusy ? "bg-muted" : "bg-primary hover:scale-105 active:scale-95"} ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`,
			children: [isRecording && /* @__PURE__ */ jsx("span", { className: "absolute inset-0 animate-ping rounded-full bg-destructive/40" }), isBusy ? /* @__PURE__ */ jsx(Loader2, { className: "h-16 w-16 animate-spin text-foreground" }) : isRecording ? /* @__PURE__ */ jsx(MicOff, { className: "h-16 w-16 text-primary-foreground" }) : /* @__PURE__ */ jsx(Mic, { className: "h-16 w-16 text-primary-foreground" })]
		}), /* @__PURE__ */ jsx("p", {
			className: "text-sm font-medium uppercase tracking-wider text-foreground/70",
			children: label
		})]
	});
}
//#endregion
//#region src/components/QRCodeDisplay.tsx
function QRCodeDisplay({ value, size = 220 }) {
	const [svg, setSvg] = useState("");
	useEffect(() => {
		let mounted = true;
		QRCode.toString(value, {
			type: "svg",
			margin: 1,
			width: size,
			color: {
				dark: "#0D1B2A",
				light: "#FFFFFF"
			}
		}).then((s) => {
			if (mounted) setSvg(s);
		}).catch(() => {
			if (mounted) setSvg("");
		});
		return () => {
			mounted = false;
		};
	}, [value, size]);
	return /* @__PURE__ */ jsxs("div", {
		className: "flex flex-col items-center gap-2",
		children: [/* @__PURE__ */ jsx("div", {
			className: "rounded-lg bg-white p-3 shadow-md",
			style: {
				width: size + 24,
				height: size + 24
			},
			dangerouslySetInnerHTML: { __html: svg }
		}), /* @__PURE__ */ jsx("p", {
			className: "text-xs text-foreground/60",
			children: "Scan to join"
		})]
	});
}
//#endregion
//#region src/hooks/useSpeechRecognition.ts
function useSpeechRecognition(sourceLang) {
	const [isRecording, setIsRecording] = useState(false);
	const [error, setError] = useState(null);
	const [supported, setSupported] = useState(true);
	const activeRef = useRef(null);
	const transcriptRef = useRef("");
	const stoppedRef = useRef(false);
	const resolverRef = useRef(null);
	const sourceLangRef = useRef(sourceLang);
	sourceLangRef.current = sourceLang;
	useEffect(() => {
		setSupported(!!(window.SpeechRecognition ?? window.webkitSpeechRecognition));
	}, []);
	const startInstance = useCallback(() => {
		const Ctor = typeof window !== "undefined" ? window.SpeechRecognition ?? window.webkitSpeechRecognition : void 0;
		if (!Ctor) return;
		const r = new Ctor();
		r.continuous = true;
		r.interimResults = true;
		r.maxAlternatives = 1;
		r.lang = getBcp47(sourceLangRef.current) || navigator.language || "en-US";
		r.onstart = () => setIsRecording(true);
		r.onresult = (e) => {
			for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) transcriptRef.current += e.results[i][0].transcript + " ";
		};
		r.onerror = (e) => {
			if (e.error === "no-speech" || e.error === "aborted") return;
			setError(`Mic error: ${e.error}`);
		};
		r.onend = () => {
			setIsRecording(false);
			if (stoppedRef.current) {
				const resolver = resolverRef.current;
				resolverRef.current = null;
				resolver?.(transcriptRef.current.trim() || null);
			} else setTimeout(() => {
				if (!stoppedRef.current) {
					const next = startInstance();
					if (next) activeRef.current = next;
				}
			}, 100);
		};
		activeRef.current = r;
		try {
			r.start();
		} catch {
			setError("Could not start microphone — check browser permissions.");
		}
		return r;
	}, []);
	const start = useCallback(() => {
		if (activeRef.current) {
			try {
				activeRef.current.abort();
			} catch {}
			activeRef.current = null;
		}
		transcriptRef.current = "";
		stoppedRef.current = false;
		resolverRef.current = null;
		setError(null);
		startInstance();
	}, [startInstance]);
	const stop = useCallback(() => {
		return new Promise((resolve) => {
			const r = activeRef.current;
			if (!r) {
				resolve(transcriptRef.current.trim() || null);
				return;
			}
			stoppedRef.current = true;
			resolverRef.current = resolve;
			try {
				r.stop();
			} catch {
				resolverRef.current = null;
				resolve(transcriptRef.current.trim() || null);
			}
		});
	}, []);
	useEffect(() => {
		return () => {
			stoppedRef.current = true;
			try {
				activeRef.current?.abort();
			} catch {}
		};
	}, []);
	return {
		isRecording,
		error,
		start,
		stop,
		supported
	};
}
//#endregion
//#region src/lib/translation.functions.ts
var InputSchema = z.object({
	roomId: z.string(),
	transcript: z.string().min(1),
	sourceLang: z.string().min(2).max(8),
	targetLangs: z.array(z.string().min(2).max(8)).min(1).max(10)
});
var translateAndBroadcast = createServerFn({ method: "POST" }).validator((data) => InputSchema.parse(data)).handler(createSsrRpc("f7df26b6184a321f9951aa66dd7fb0d1266cd812525ad6a79d322324ab4352f6"));
//#endregion
//#region src/routes/supervisor.$roomId.tsx?tsr-split=component
function SupervisorView() {
	const { roomId } = Route.useParams();
	const navigate = useNavigate();
	const translate = useServerFn(translateAndBroadcast);
	const getRoom = useServerFn(getRoomById);
	const [sourceLang, setSourceLang] = useState("en");
	const [targetLangs, setTargetLangs] = useState([
		"es",
		"hi",
		"ta"
	]);
	const [busy, setBusy] = useState(false);
	const [lastTranscript, setLastTranscript] = useState(null);
	const [lastLatency, setLastLatency] = useState(null);
	const [showQR, setShowQR] = useState(false);
	const [showMembers, setShowMembers] = useState(false);
	const [error, setError] = useState(null);
	const [logs, setLogs] = useState([]);
	const [joinUrl, setJoinUrl] = useState("");
	const [textInput, setTextInput] = useState("");
	const sourceLangRef = useRef(sourceLang);
	sourceLangRef.current = sourceLang;
	const { isRecording, error: recError, start, stop, supported } = useSpeechRecognition(sourceLang);
	const { isPlaying } = useSpeechSynthesis();
	const { connected, members, broadcastAdminStatus, broadcastTranslation } = useRoomChannel(roomId, "admin", sourceLang, useCallback((_b) => {}, []));
	const workerCount = members.filter((m) => m.role === "worker").length;
	const { data: room } = useQuery({
		queryKey: ["room", roomId],
		queryFn: () => getRoom({ data: { id: roomId } }),
		retry: false
	});
	useEffect(() => {
		setJoinUrl(`${window.location.origin}/room/${roomId}`);
	}, [roomId]);
	useEffect(() => {
		if (recError) setError(recError);
	}, [recError]);
	const handleStart = () => {
		broadcastAdminStatus("speaking");
		start();
	};
	const handleTextTranslate = async () => {
		const transcript = textInput.trim();
		if (!transcript || targetLangs.length === 0 || busy) return;
		setBusy(true);
		setError(null);
		setLastTranscript(transcript);
		setTextInput("");
		const t0 = Date.now();
		try {
			const result = await translate({ data: {
				roomId,
				transcript,
				sourceLang,
				targetLangs
			} });
			const latency = Date.now() - t0;
			setLastLatency(latency);
			for (const t of result.translations) await broadcastTranslation(t.targetLang, t.text);
			setLogs((prev) => [{
				source_lang: sourceLang,
				target_lang: targetLangs.join(", "),
				transcript_snippet: transcript,
				latency_ms: latency
			}, ...prev.slice(0, 7)]);
			if (result.failed.length > 0) setError(`Partial failure: ${result.failed.join("; ")}`);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Translation failed");
		} finally {
			setBusy(false);
		}
	};
	const handleStop = async () => {
		const transcript = await stop();
		if (!transcript) {
			broadcastAdminStatus("idle");
			setError("No speech detected — please try again.");
			return;
		}
		if (targetLangs.length === 0) {
			broadcastAdminStatus("idle");
			return;
		}
		broadcastAdminStatus("translating");
		setBusy(true);
		setError(null);
		setLastTranscript(transcript);
		const t0 = Date.now();
		try {
			broadcastAdminStatus("broadcasting");
			const result = await translate({ data: {
				roomId,
				transcript,
				sourceLang,
				targetLangs
			} });
			const latency = Date.now() - t0;
			setLastLatency(latency);
			for (const t of result.translations) await broadcastTranslation(t.targetLang, t.text);
			setLogs((prev) => [{
				source_lang: sourceLang,
				target_lang: targetLangs.join(", "),
				transcript_snippet: transcript,
				latency_ms: latency
			}, ...prev.slice(0, 7)]);
			if (result.failed.length > 0) setError(`Partial failure: ${result.failed.join("; ")}`);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Translation failed");
		} finally {
			setBusy(false);
			broadcastAdminStatus("idle");
		}
	};
	return /* @__PURE__ */ jsxs("main", {
		className: "min-h-screen bg-background text-foreground",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "mx-auto flex min-h-screen max-w-2xl flex-col px-5 py-6",
			children: [
				/* @__PURE__ */ jsxs("header", {
					className: "mb-6 flex items-center justify-between gap-3",
					children: [
						/* @__PURE__ */ jsx("button", {
							onClick: () => navigate({ to: "/" }),
							className: "text-xs uppercase tracking-widest text-foreground/50 hover:text-foreground",
							children: "← Home"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "flex-1 text-center",
							children: [/* @__PURE__ */ jsx("p", {
								className: "text-xs uppercase tracking-widest text-foreground/50",
								children: room?.name ?? "Worksite"
							}), /* @__PURE__ */ jsx("p", {
								className: "font-mono text-base font-bold tracking-widest",
								children: room?.code ?? "…"
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ jsx("button", {
								"aria-label": "Speaker status",
								className: `flex h-9 w-9 items-center justify-center rounded-full border transition ${isPlaying ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground/50"}`,
								children: /* @__PURE__ */ jsx(Volume2, { className: "h-4 w-4" })
							}), /* @__PURE__ */ jsxs("button", {
								onClick: () => setShowQR(true),
								className: "flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:border-primary",
								children: [/* @__PURE__ */ jsx(QrCode, { className: "h-5 w-5" }), " QR"]
							})]
						})
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mb-4 flex items-center justify-between",
					children: [/* @__PURE__ */ jsx(StatusIndicator, {
						connected,
						latencyMs: lastLatency
					}), /* @__PURE__ */ jsxs("button", {
						onClick: () => setShowMembers((v) => !v),
						className: "flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium hover:border-primary",
						children: [
							/* @__PURE__ */ jsx(Users, { className: "h-3.5 w-3.5" }),
							workerCount,
							" worker",
							workerCount !== 1 ? "s" : "",
							" in room"
						]
					})]
				}),
				showMembers && /* @__PURE__ */ jsxs("div", {
					className: "mb-4 rounded-xl border border-border bg-card p-3",
					children: [/* @__PURE__ */ jsxs("p", {
						className: "mb-2 text-[10px] uppercase tracking-widest text-foreground/40",
						children: [
							"People in room (",
							members.length,
							")"
						]
					}), members.length === 0 ? /* @__PURE__ */ jsx("p", {
						className: "text-xs text-foreground/40",
						children: "No one yet."
					}) : /* @__PURE__ */ jsx("ul", {
						className: "space-y-1",
						children: members.map((m) => /* @__PURE__ */ jsxs("li", {
							className: "flex items-center justify-between text-xs",
							children: [/* @__PURE__ */ jsxs("span", {
								className: "flex items-center gap-2",
								children: [m.role === "admin" ? /* @__PURE__ */ jsx(Mic, { className: "h-3 w-3 text-primary" }) : /* @__PURE__ */ jsx(Volume2, { className: "h-3 w-3 text-foreground/50" }), /* @__PURE__ */ jsx("span", {
									className: m.role === "admin" ? "font-semibold text-primary" : "text-foreground/80",
									children: m.role === "admin" ? "You (Admin)" : "Worker"
								})]
							}), /* @__PURE__ */ jsx("span", {
								className: "text-foreground/40",
								children: getLanguageName(m.language)
							})]
						}, m.id))
					})]
				}),
				/* @__PURE__ */ jsxs("p", {
					className: "mb-4 text-center text-xs text-foreground/40",
					children: [
						"Broadcasting to ",
						targetLangs.length,
						" language",
						targetLangs.length === 1 ? "" : "s"
					]
				}),
				!supported && /* @__PURE__ */ jsx("p", {
					className: "mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive",
					children: "Speech recognition is not supported in this browser. Use Chrome or Edge."
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "flex flex-col items-center gap-6 py-8",
					children: [
						/* @__PURE__ */ jsx(PushToTalkButton, {
							isRecording,
							isBusy: busy,
							disabled: targetLangs.length === 0 || !supported,
							onStart: handleStart,
							onStop: handleStop
						}),
						lastTranscript && /* @__PURE__ */ jsxs("div", {
							className: "w-full rounded-lg border border-border bg-card/60 p-3",
							children: [/* @__PURE__ */ jsxs("p", {
								className: "text-[10px] uppercase tracking-widest text-foreground/40",
								children: [
									"Heard (",
									getLanguageName(sourceLang),
									")"
								]
							}), /* @__PURE__ */ jsx("p", {
								className: "mt-1 text-sm text-foreground/90",
								children: lastTranscript
							})]
						}),
						error && /* @__PURE__ */ jsx("p", {
							className: "w-full rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive",
							children: error
						})
					]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "flex gap-2",
					children: [/* @__PURE__ */ jsx("input", {
						type: "text",
						value: textInput,
						onChange: (e) => setTextInput(e.target.value),
						onKeyDown: (e) => e.key === "Enter" && handleTextTranslate(),
						placeholder: `Type in ${getLanguageName(sourceLang)} and translate…`,
						disabled: busy,
						className: "flex-1 rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50"
					}), /* @__PURE__ */ jsx("button", {
						onClick: handleTextTranslate,
						disabled: busy || !textInput.trim() || targetLangs.length === 0,
						className: "rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50",
						children: "Send"
					})]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "space-y-4 rounded-2xl border border-border bg-card p-4",
					children: [/* @__PURE__ */ jsx(LanguageSelector, {
						value: sourceLang,
						onChange: setSourceLang,
						label: "I speak"
					}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
						className: "mb-2 text-sm font-medium text-foreground/80",
						children: "Translate to"
					}), /* @__PURE__ */ jsx(MultiLanguageSelector, {
						value: targetLangs,
						onChange: setTargetLangs,
						exclude: sourceLang
					})] })]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "mt-6 rounded-2xl border border-border bg-card p-4",
					children: [/* @__PURE__ */ jsx("h3", {
						className: "mb-3 text-sm font-semibold",
						children: "Recent translations"
					}), logs.length > 0 ? /* @__PURE__ */ jsx("ul", {
						className: "space-y-2 text-xs",
						children: logs.map((l, i) => /* @__PURE__ */ jsxs("li", {
							className: "flex items-start justify-between gap-2 border-b border-border/50 pb-2 last:border-0",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ jsxs("span", {
									className: "font-mono text-foreground/50",
									children: [
										getLanguageName(l.source_lang),
										" → ",
										l.target_lang
									]
								}), /* @__PURE__ */ jsx("p", {
									className: "truncate text-foreground/80",
									children: l.transcript_snippet
								})]
							}), /* @__PURE__ */ jsx("span", {
								className: "shrink-0 text-foreground/40",
								children: `${(l.latency_ms / 1e3).toFixed(1)}s`
							})]
						}, i))
					}) : /* @__PURE__ */ jsx("p", {
						className: "text-xs text-foreground/40",
						children: "No translations yet."
					})]
				})
			]
		}), showQR && joinUrl && /* @__PURE__ */ jsx("div", {
			className: "fixed inset-0 z-50 flex items-center justify-center bg-background/90 px-6 backdrop-blur",
			onClick: () => setShowQR(false),
			children: /* @__PURE__ */ jsxs("div", {
				className: "relative flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-6",
				onClick: (e) => e.stopPropagation(),
				children: [
					/* @__PURE__ */ jsx("button", {
						onClick: () => setShowQR(false),
						className: "absolute right-3 top-3 text-foreground/50 hover:text-foreground",
						"aria-label": "Close",
						children: /* @__PURE__ */ jsx(X, { className: "h-5 w-5" })
					}),
					/* @__PURE__ */ jsx("h3", {
						className: "text-lg font-semibold",
						children: "Workers scan to join"
					}),
					/* @__PURE__ */ jsx(QRCodeDisplay, {
						value: joinUrl,
						size: 240
					}),
					/* @__PURE__ */ jsx("p", {
						className: "font-mono text-2xl font-bold tracking-widest",
						children: room?.code
					}),
					/* @__PURE__ */ jsxs("p", {
						className: "text-xs text-foreground/50",
						children: [LANGUAGES.length, " languages supported"]
					})
				]
			})
		})]
	});
}
//#endregion
export { SupervisorView as component };
