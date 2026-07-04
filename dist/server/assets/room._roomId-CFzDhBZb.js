import { a as useServerFn, r as getRoomById } from "./rooms.functions-BQeBHAD0.js";
import { t as Route } from "./room._roomId-CCZAITco.js";
import { i as LanguageSelector, n as useSpeechSynthesis, r as StatusIndicator, s as getLanguageName, t as useRoomChannel } from "./useRoomChannel-DMwZkx3H.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { jsx, jsxs } from "react/jsx-runtime";
import { useQuery } from "@tanstack/react-query";
import { Headphones, Loader2, Mic, Users, Volume2 } from "lucide-react";
//#region src/routes/room.$roomId.tsx?tsr-split=component
function AdminStatusBanner({ status }) {
	if (status === "idle") return null;
	const { label, color } = {
		speaking: {
			label: "Admin is speaking…",
			color: "bg-blue-500/10 text-blue-400 border-blue-500/30"
		},
		translating: {
			label: "Translating…",
			color: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30"
		},
		broadcasting: {
			label: "Broadcasting to your device",
			color: "bg-primary/10 text-primary border-primary/30"
		}
	}[status];
	return /* @__PURE__ */ jsxs("div", {
		className: `flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${color}`,
		children: [/* @__PURE__ */ jsx(Loader2, { className: "h-4 w-4 animate-spin" }), label]
	});
}
function WorkerView() {
	const { roomId } = Route.useParams();
	const navigate = useNavigate();
	const [step, setStep] = useState("pick-language");
	const [language, setLanguage] = useState(() => typeof localStorage !== "undefined" ? localStorage.getItem("bridgebot:language") ?? "en" : "en");
	const [lastText, setLastText] = useState(null);
	const [audioUnlocked, setAudioUnlocked] = useState(false);
	const languageRef = useRef(language);
	languageRef.current = language;
	const stepRef = useRef(step);
	stepRef.current = step;
	useEffect(() => {
		if (typeof localStorage !== "undefined") localStorage.setItem("bridgebot:language", language);
	}, [language]);
	const { isPlaying, speak } = useSpeechSynthesis();
	const unlockAudio = useCallback(() => {
		if (audioUnlocked) return;
		const utter = new SpeechSynthesisUtterance("");
		utter.volume = 0;
		speechSynthesis.speak(utter);
		setAudioUnlocked(true);
	}, [audioUnlocked]);
	const { connected, members, adminStatus } = useRoomChannel(roomId, "worker", language, useCallback((b) => {
		if (stepRef.current !== "listening") return;
		speak(b.text, languageRef.current);
		setLastText(b.text);
	}, [speak]));
	const getRoom = useServerFn(getRoomById);
	const { data: room, isLoading } = useQuery({
		queryKey: ["room", roomId],
		queryFn: () => getRoom({ data: { id: roomId } }),
		retry: false
	});
	const workerCount = members.filter((m) => m.role === "worker").length;
	const adminOnline = members.some((m) => m.role === "admin");
	if (isLoading) return /* @__PURE__ */ jsx("main", {
		className: "flex min-h-screen items-center justify-center bg-background text-foreground/60",
		children: "Loading room…"
	});
	if (!room) return /* @__PURE__ */ jsxs("main", {
		className: "flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center",
		children: [/* @__PURE__ */ jsx("p", {
			className: "text-foreground/70",
			children: "Room not found."
		}), /* @__PURE__ */ jsx("button", {
			onClick: () => navigate({ to: "/" }),
			className: "text-primary underline",
			children: "Back home"
		})]
	});
	if (step === "pick-language") return /* @__PURE__ */ jsx("main", {
		className: "min-h-screen bg-background text-foreground",
		children: /* @__PURE__ */ jsxs("div", {
			className: "mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-8 px-6 py-10",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "text-center",
					children: [/* @__PURE__ */ jsx("p", {
						className: "text-xs uppercase tracking-widest text-foreground/50",
						children: room.name
					}), /* @__PURE__ */ jsx("p", {
						className: "font-mono text-2xl font-bold tracking-widest",
						children: room.code
					})]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "flex h-20 w-20 items-center justify-center rounded-full bg-primary/20",
					children: /* @__PURE__ */ jsx(Headphones, { className: "h-10 w-10 text-primary" })
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "w-full space-y-2 text-center",
					children: [/* @__PURE__ */ jsx("p", {
						className: "text-lg font-semibold",
						children: "Choose your language"
					}), /* @__PURE__ */ jsx("p", {
						className: "text-sm text-foreground/60",
						children: "You will hear all announcements spoken in this language."
					})]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "w-full",
					children: /* @__PURE__ */ jsx(LanguageSelector, {
						value: language,
						onChange: setLanguage,
						label: "I want to hear"
					})
				}),
				/* @__PURE__ */ jsxs("button", {
					onClick: () => {
						unlockAudio();
						setStep("listening");
					},
					className: "w-full rounded-full bg-primary py-4 text-base font-semibold text-primary-foreground shadow-lg transition hover:opacity-90",
					children: ["Enter room — ", getLanguageName(language)]
				})
			]
		})
	});
	return /* @__PURE__ */ jsx("main", {
		className: "min-h-screen bg-background text-foreground",
		children: /* @__PURE__ */ jsxs("div", {
			className: "mx-auto flex min-h-screen max-w-md flex-col px-6 py-8",
			children: [
				/* @__PURE__ */ jsxs("header", {
					className: "mb-6 flex items-center justify-between",
					children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
						className: "text-xs uppercase tracking-widest text-foreground/50",
						children: room.name
					}), /* @__PURE__ */ jsx("p", {
						className: "font-mono text-lg font-bold tracking-widest",
						children: room.code
					})] }), /* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ jsx(StatusIndicator, { connected }), /* @__PURE__ */ jsx("button", {
							onClick: () => setStep("pick-language"),
							className: "rounded-full border border-border bg-card px-3 py-1.5 text-xs text-foreground/60 hover:border-primary hover:text-foreground",
							children: getLanguageName(language)
						})]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mb-5 flex items-center justify-between rounded-xl border border-border bg-card px-4 py-2.5",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-2 text-xs text-foreground/60",
						children: [/* @__PURE__ */ jsx(Mic, { className: `h-3.5 w-3.5 ${adminOnline ? "text-primary" : "text-foreground/30"}` }), /* @__PURE__ */ jsxs("span", {
							className: adminOnline ? "text-primary font-medium" : "text-foreground/40",
							children: ["Admin ", adminOnline ? "online" : "offline"]
						})]
					}), /* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-1.5 text-xs text-foreground/50",
						children: [
							/* @__PURE__ */ jsx(Users, { className: "h-3.5 w-3.5" }),
							workerCount,
							" worker",
							workerCount !== 1 ? "s" : ""
						]
					})]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "mb-5",
					children: /* @__PURE__ */ jsx(AdminStatusBanner, { status: adminStatus })
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "flex flex-1 flex-col items-center justify-center gap-6",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: `relative flex h-44 w-44 items-center justify-center rounded-full transition-all duration-300 ${isPlaying ? "scale-110 bg-primary/25 ring-8 ring-primary/20" : adminStatus !== "idle" ? "bg-yellow-500/10 ring-2 ring-yellow-500/20" : "bg-card ring-1 ring-border"}`,
							children: [isPlaying && /* @__PURE__ */ jsx("span", { className: "absolute inset-0 animate-ping rounded-full bg-primary/20" }), /* @__PURE__ */ jsx(Volume2, { className: `h-20 w-20 transition-colors duration-300 ${isPlaying ? "text-primary" : adminStatus !== "idle" ? "text-yellow-400/60" : "text-foreground/30"}` })]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "text-sm font-medium uppercase tracking-widest text-foreground/60",
							children: isPlaying ? "Speaking translation…" : adminStatus === "speaking" ? "Admin is speaking…" : adminStatus === "translating" ? "Translating…" : adminStatus === "broadcasting" ? "Incoming…" : "Waiting for broadcast…"
						}),
						lastText && /* @__PURE__ */ jsxs("div", {
							className: "w-full rounded-xl border border-border bg-card p-4 text-center",
							children: [/* @__PURE__ */ jsxs("p", {
								className: "text-[10px] uppercase tracking-widest text-foreground/40",
								children: ["Last message · ", getLanguageName(language)]
							}), /* @__PURE__ */ jsxs("p", {
								className: "mt-2 text-sm leading-relaxed text-foreground/90",
								children: [
									"\"",
									lastText,
									"\""
								]
							})]
						})
					]
				})
			]
		})
	});
}
//#endregion
export { WorkerView as component };
