import { createClient } from "@supabase/supabase-js";
import { createHandler } from "./handler.js";
const env = Deno.env.toObject();
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
Deno.serve(createHandler({ db, env }));
