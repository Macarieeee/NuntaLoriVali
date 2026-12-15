import { createClient } from "@supabase/supabase-js";
export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
export const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "";
export const isConfigured = Boolean(supabaseUrl && supabaseKey);
export const supabase = isConfigured
  ? createClient(supabaseUrl, supabaseKey)
  : null;
export async function callRsvp(body, accessToken) {
  if (!isConfigured)
    throw new Error("Formularul online nu este încă disponibil.");
  let response;
  try {
    response = await fetch(supabaseUrl + "/functions/v1/rsvp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseKey,
        ...(accessToken ? { Authorization: "Bearer " + accessToken } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw new Error(
      "Nu am putut confirma salvarea. Verifică internetul și apasă din nou Trimite confirmarea.",
    );
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(result.error || "Cererea nu a reușit. Încearcă din nou.");
  return result;
}
