import { COLUMNS } from "../../supabase/functions/_shared/data.js";
export const ADMIN_COLUMNS = [
  "id",
  "created_at",
  "last_request_id",
  "notification_status",
  ...COLUMNS.map(([key]) => key),
].join(",");
// Keyset pagination avoids the API's default row limit truncating dashboard totals/exports.
export async function fetchAllRsvps(client, signal) {
  const { data: membership, error: membershipError } = await client
    .from("wedding_admins")
    .select("user_id")
    .maybeSingle()
    .abortSignal(signal);
  if (membershipError)
    throw new Error("Nu am putut verifica accesul. Încearcă din nou.");
  if (!membership)
    throw new Error("Contul tău nu are acces la lista invitaților.");
  const rows = [];
  let cursor;
  while (true) {
    let query = client
      .from("rsvps")
      .select(ADMIN_COLUMNS)
      .order("id")
      .limit(500)
      .abortSignal(signal);
    if (cursor) query = query.gt("id", cursor);
    const { data, error } = await query;
    if (error)
      throw new Error("Lista invitaților nu a putut fi încărcată. Reîncearcă.");
    if (!data.length) return rows;
    rows.push(...data);
    cursor = data.at(-1).id;
  }
}
