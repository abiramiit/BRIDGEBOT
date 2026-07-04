import { a as useServerFn, n as getRoomByCode, t as createRoom } from "./rooms.functions-BQeBHAD0.js";
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { jsx, jsxs } from "react/jsx-runtime";
import { Languages, Loader2, Radio, ScanLine } from "lucide-react";
//#region src/routes/index.tsx?tsr-split=component
function Landing() {
	const navigate = useNavigate();
	const create = useServerFn(createRoom);
	const join = useServerFn(getRoomByCode);
	const [name, setName] = useState("Worksite");
	const [code, setCode] = useState("");
	const [busy, setBusy] = useState(null);
	const [err, setErr] = useState(null);
	const handleCreate = async () => {
		setBusy("create");
		setErr(null);
		try {
			navigate({
				to: "/supervisor/$roomId",
				params: { roomId: (await create({ data: { name: name || "Worksite" } })).id }
			});
		} catch (e) {
			setErr(e instanceof Error ? e.message : "Could not create room");
		} finally {
			setBusy(null);
		}
	};
	const handleJoin = async () => {
		if (!code.trim()) return;
		setBusy("join");
		setErr(null);
		try {
			navigate({
				to: "/room/$roomId",
				params: { roomId: (await join({ data: { code: code.trim() } })).id }
			});
		} catch (e) {
			setErr(e instanceof Error ? e.message : "Room not found");
		} finally {
			setBusy(null);
		}
	};
	return /* @__PURE__ */ jsx("main", {
		className: "min-h-screen bg-background text-foreground",
		children: /* @__PURE__ */ jsxs("div", {
			className: "mx-auto flex min-h-screen max-w-md flex-col px-6 py-10",
			children: [
				/* @__PURE__ */ jsxs("header", {
					className: "mb-12 flex items-center gap-3",
					children: [/* @__PURE__ */ jsx("div", {
						className: "flex h-10 w-10 items-center justify-center rounded-xl bg-primary",
						children: /* @__PURE__ */ jsx(Radio, { className: "h-5 w-5 text-primary-foreground" })
					}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h1", {
						className: "text-xl font-bold tracking-tight",
						children: "BridgeBot"
					}), /* @__PURE__ */ jsx("p", {
						className: "text-xs text-foreground/60",
						children: "Real-time site translator"
					})] })]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "mb-10",
					children: [/* @__PURE__ */ jsxs("h2", {
						className: "text-3xl font-bold leading-tight",
						children: ["Speak once. ", /* @__PURE__ */ jsx("span", {
							className: "text-primary",
							children: "Heard everywhere."
						})]
					}), /* @__PURE__ */ jsx("p", {
						className: "mt-3 text-sm text-foreground/70",
						children: "Push to talk in your language — every worker's phone plays it back in theirs."
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "space-y-6 rounded-2xl border border-border bg-card p-5 shadow-lg",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "flex items-center gap-2 text-sm font-semibold",
									children: [/* @__PURE__ */ jsx(Radio, { className: "h-4 w-4 text-primary" }), " Start a session"]
								}),
								/* @__PURE__ */ jsx("input", {
									value: name,
									onChange: (e) => setName(e.target.value),
									placeholder: "Worksite name",
									maxLength: 80,
									className: "w-full rounded-lg border border-border bg-background px-4 py-3 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
								}),
								/* @__PURE__ */ jsxs("button", {
									onClick: handleCreate,
									disabled: busy !== null,
									className: "flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50",
									children: [busy === "create" ? /* @__PURE__ */ jsx(Loader2, { className: "h-4 w-4 animate-spin" }) : /* @__PURE__ */ jsx(Languages, { className: "h-4 w-4" }), "Create supervisor room"]
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "flex items-center gap-3 text-xs text-foreground/40",
							children: [
								/* @__PURE__ */ jsx("span", { className: "h-px flex-1 bg-border" }),
								"OR",
								/* @__PURE__ */ jsx("span", { className: "h-px flex-1 bg-border" })
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "flex items-center gap-2 text-sm font-semibold",
									children: [/* @__PURE__ */ jsx(ScanLine, { className: "h-4 w-4 text-primary" }), " Join as worker"]
								}),
								/* @__PURE__ */ jsx("input", {
									value: code,
									onChange: (e) => setCode(e.target.value.toUpperCase()),
									placeholder: "Room code (e.g. AB23CD)",
									maxLength: 8,
									className: "w-full rounded-lg border border-border bg-background px-4 py-3 text-base uppercase tracking-widest focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
								}),
								/* @__PURE__ */ jsxs("button", {
									onClick: handleJoin,
									disabled: busy !== null || !code.trim(),
									className: "flex w-full items-center justify-center gap-2 rounded-lg border border-primary bg-transparent px-4 py-3 font-semibold text-primary transition hover:bg-primary/10 disabled:opacity-50",
									children: [busy === "join" ? /* @__PURE__ */ jsx(Loader2, { className: "h-4 w-4 animate-spin" }) : null, "Join room"]
								})
							]
						}),
						err && /* @__PURE__ */ jsx("p", {
							className: "rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive",
							children: err
						})
					]
				}),
				/* @__PURE__ */ jsx("footer", {
					className: "mt-auto pt-10 text-center text-xs text-foreground/40",
					children: /* @__PURE__ */ jsx(Link, {
						to: "/",
						className: "hover:text-foreground/70",
						children: "BridgeBot · built by Nivetha"
					})
				})
			]
		})
	});
}
//#endregion
export { Landing as component };
