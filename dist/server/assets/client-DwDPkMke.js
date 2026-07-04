import { createClient } from "@supabase/supabase-js";
//#region src/integrations/supabase/client.ts
function createSupabaseClient() {
	return createClient("https://zjnhswygjazsxcsvghrd.supabase.co", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpqbmhzd3lnamF6c3hjc3ZnaHJkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI1NDEzMTgsImV4cCI6MjA5ODExNzMxOH0.t4Q0rk50lHfrcXpgJDc9ZrKYEiV-yQy_tGg94tv9m2o", {
		auth: {
			storage: typeof window !== "undefined" ? localStorage : void 0,
			persistSession: true,
			autoRefreshToken: true
		},
		realtime: { params: { eventsPerSecond: 10 } }
	});
}
var _supabase;
var supabase = new Proxy({}, { get(_, prop, receiver) {
	if (!_supabase) _supabase = createSupabaseClient();
	return Reflect.get(_supabase, prop, receiver);
} });
//#endregion
export { supabase as t };
