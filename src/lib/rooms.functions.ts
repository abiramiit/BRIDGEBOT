import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

function generateCode(): string {
  // 6-char base32 (no ambiguous chars)
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

export const createRoom = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z.object({ name: z.string().trim().min(1).max(80).default("Worksite") }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Try a few times in the (extremely rare) event of a code collision.
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateCode();
      const { data: row, error } = await supabaseAdmin
        .from("rooms")
        .insert({ code, name: data.name })
        .select("id, code, name")
        .single();
      if (!error && row) return row;
      if (error && !String(error.message).toLowerCase().includes("duplicate")) {
        throw new Error(error.message);
      }
    }
    throw new Error("Could not generate a unique room code");
  });

export const getRoomByCode = createServerFn({ method: "GET" })
  .validator((data: unknown) => z.object({ code: z.string().trim().toUpperCase() }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("rooms")
      .select("id, code, name")
      .eq("code", data.code)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("Room not found");
    return row;
  });
