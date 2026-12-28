// The app has no sign-in: the owner asked for it to open without passwords or codes, so every
// operation under src/routes/api/public/ is callable by anyone. Every table stays closed to the
// public keys, so routes read and write with the service-role client.

export async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** The one `people` row every sale and stock note is recorded under. */
export async function house(): Promise<string> {
  const admin = await db();
  const find = () => admin.from("people").select("id").eq("role", "owner").maybeSingle();
  const found = await find();
  if (found.error) throw found.error;
  if (found.data) return found.data.id;
  const created = await admin
    .from("people")
    .insert({ name: "Luna Refeição", role: "owner", secret_hash: "none" })
    .select("id")
    .single();
  if (!created.error) return created.data.id;
  // Two first calls at once: the other one created the row.
  const again = await find();
  if (again.error || !again.data) throw created.error;
  return again.data.id;
}
