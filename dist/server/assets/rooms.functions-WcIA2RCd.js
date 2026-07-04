import { i as createServerFn } from "./esm-Dova13aH.js";
import { t as createServerRpc } from "./createServerRpc-WJgk8O8C.js";
import { z } from "zod";
//#region src/lib/rooms.functions.ts?tss-serverfn-split
function generateCode() {
	const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
	let out = "";
	for (let i = 0; i < 6; i++) out += alphabet[Math.floor(Math.random() * 31)];
	return out;
}
var createRoom_createServerFn_handler = createServerRpc({
	id: "6a56a1959ab0c01348361c8afd3f81642ccaed0e6f7386bdeffc960904161e74",
	name: "createRoom",
	filename: "src/lib/rooms.functions.ts"
}, (opts) => createRoom.__executeServer(opts));
var createRoom = createServerFn({ method: "POST" }).validator((data) => z.object({ name: z.string().trim().min(1).max(80).default("Worksite") }).parse(data)).handler(createRoom_createServerFn_handler, async ({ data }) => {
	const { supabaseAdmin } = await import("./client.server-Bl14FYsb.js");
	let code = generateCode();
	for (let i = 0; i < 10; i++) {
		const { data: existing } = await supabaseAdmin.from("rooms").select("id").eq("code", code).maybeSingle();
		if (!existing) break;
		code = generateCode();
	}
	const { data: room, error } = await supabaseAdmin.from("rooms").insert({
		code,
		name: data.name
	}).select().single();
	if (error || !room) throw new Error(error?.message ?? "Could not create room");
	return room;
});
var getRoomByCode_createServerFn_handler = createServerRpc({
	id: "46e88b5816d6c80c13744b3ad10987854d967bd7fb8fbcdc11bdc6afa8bea26b",
	name: "getRoomByCode",
	filename: "src/lib/rooms.functions.ts"
}, (opts) => getRoomByCode.__executeServer(opts));
var getRoomByCode = createServerFn({ method: "GET" }).validator((data) => z.object({ code: z.string().trim().toUpperCase() }).parse(data)).handler(getRoomByCode_createServerFn_handler, async ({ data }) => {
	const { supabaseAdmin } = await import("./client.server-Bl14FYsb.js");
	const { data: room, error } = await supabaseAdmin.from("rooms").select().eq("code", data.code).maybeSingle();
	if (error) throw new Error(error.message);
	if (!room) throw new Error("Room not found");
	return room;
});
var getRoomById_createServerFn_handler = createServerRpc({
	id: "3632f0d853e8ede250495ad32ad047e761d504e46223bf2d32ba6fd265c3fd2a",
	name: "getRoomById",
	filename: "src/lib/rooms.functions.ts"
}, (opts) => getRoomById.__executeServer(opts));
var getRoomById = createServerFn({ method: "GET" }).validator((data) => z.object({ id: z.string().min(1) }).parse(data)).handler(getRoomById_createServerFn_handler, async ({ data }) => {
	const { supabaseAdmin } = await import("./client.server-Bl14FYsb.js");
	const { data: room, error } = await supabaseAdmin.from("rooms").select().eq("id", data.id).maybeSingle();
	if (error) throw new Error(error.message);
	if (!room) throw new Error("Room not found");
	return room;
});
//#endregion
export { createRoom_createServerFn_handler, getRoomByCode_createServerFn_handler, getRoomById_createServerFn_handler };
