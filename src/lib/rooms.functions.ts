import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

function generateCode(): string {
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

    // Generate a unique code (retry on collision)
    let code = generateCode();
    for (let i = 0; i < 10; i++) {
      const { data: existing } = await supabaseAdmin
        .from("rooms")
        .select("id")
        .eq("code", code)
        .maybeSingle();
      if (!existing) break;
      code = generateCode();
    }

    const { data: room, error } = await supabaseAdmin
      .from("rooms")
      .insert({ code, name: data.name })
      .select()
      .single();

    if (error || !room) throw new Error(error?.message ?? "Could not create room");
    return room;
  });

export const getRoomByCode = createServerFn({ method: "GET" })
  .validator((data: unknown) => z.object({ code: z.string().trim().toUpperCase() }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: room, error } = await supabaseAdmin
      .from("rooms")
      .select()
      .eq("code", data.code)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!room) throw new Error("Room not found");
    return room;
  });

export const getRoomById = createServerFn({ method: "GET" })
  .validator((data: unknown) => z.object({ id: z.string().min(1) }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: room, error } = await supabaseAdmin
      .from("rooms")
      .select()
      .eq("id", data.id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!room) throw new Error("Room not found");
    return room;
  });
