// The restaurant's data, shared by the phone operations under src/routes/api/public/ and the
// web pages' server functions in store.functions.ts, so both always read and write the same way.
import { db, house } from "@/lib/access";
import { apiError } from "@/lib/api-route";

export async function listDishes() {
  const supabase = await db();
  const { data, error } = await supabase
    .from("dishes")
    .select("id, name, price_cents, dish_costs(cost_cents)")
    .is("archived_at", null)
    .order("name")
    .order("id");
  if (error) throw error;
  return {
    dishes: data.map((d) => ({
      id: d.id,
      name: d.name,
      priceCents: d.price_cents,
      costCents: d.dish_costs?.cost_cents ?? null,
    })),
  };
}

export async function saveDish(input: { id?: string | undefined; name: string; priceCents: number; costCents: number }) {
  const supabase = await db();
  const values = { name: input.name, price_cents: input.priceCents };
  const query = input.id
    ? supabase.from("dishes").update(values).eq("id", input.id)
    : supabase.from("dishes").insert(values);
  const { data, error } = await query.select("id, name, price_cents").maybeSingle();
  if (error) throw error;
  if (!data) throw apiError(404, "Prato não encontrado");
  const cost = await supabase.from("dish_costs").upsert({ dish_id: data.id, cost_cents: input.costCents });
  if (cost.error) throw cost.error;
  return { id: data.id, name: data.name, priceCents: data.price_cents, costCents: input.costCents };
}

export async function setDishArchived(input: { id: string; archived: boolean }) {
  const supabase = await db();
  const { data, error } = await supabase
    .from("dishes")
    .update({ archived_at: input.archived ? new Date().toISOString() : null })
    .eq("id", input.id)
    .select("id");
  if (error) throw error;
  if (data.length === 0) throw apiError(404, "Prato não encontrado");
  return { ok: true };
}

export async function listSales(input: { since: string }) {
  const supabase = await db();
  const { data, error } = await supabase
    .from("sales")
    .select("id, total_cents, received_cents, created_at, sale_items(dish_name, quantity)")
    .gte("created_at", input.since)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(500);
  if (error) throw error;
  return {
    sales: data.map((s) => ({
      id: s.id,
      totalCents: s.total_cents,
      receivedCents: s.received_cents,
      createdAt: s.created_at,
      items: s.sale_items.map((i) => ({ name: i.dish_name, quantity: i.quantity })),
    })),
  };
}

// Prices and costs come from the database, never from the caller.
export async function registerSale(input: { items: { dishId: string; quantity: number }[]; receivedCents: number }) {
  const supabase = await db();
  const { data, error } = await supabase.rpc("register_sale", {
    _person: await house(),
    _items: input.items.map((i) => ({ dish_id: i.dishId, quantity: i.quantity })),
    _received_cents: input.receivedCents,
  });
  if (error) {
    if (error.message === "insufficient_payment") throw apiError(400, "O valor recebido é menor que o total");
    if (error.message === "invalid_items") throw apiError(409, "Um prato mudou. Confira o pedido");
    throw error;
  }
  return { id: data };
}

export async function cancelSale(input: { id: string }) {
  const supabase = await db();
  const { data, error } = await supabase.rpc("cancel_sale", {
    _person: await house(),
    _is_owner: true,
    _sale_id: input.id,
  });
  if (error) throw error;
  if (!data) throw apiError(404, "Venda não encontrada");
  return { ok: true };
}

export async function getReport(input: { timeZone: string; periodDays: number }) {
  const supabase = await db();
  const [days, top] = await Promise.all([
    supabase.rpc("sales_by_day", { _tz: input.timeZone, _days: input.periodDays * 2 }),
    supabase.rpc("top_dishes", { _tz: input.timeZone, _days: input.periodDays }),
  ]);
  if (days.error) throw days.error;
  if (top.error) throw top.error;
  return {
    days: days.data.map((d) => ({
      day: d.day,
      salesCount: d.sales_count,
      revenueCents: d.revenue_cents,
      costCents: d.cost_cents,
    })),
    topDishes: top.data.map((d) => ({ name: d.dish_name, quantity: d.quantity, revenueCents: d.revenue_cents })),
  };
}

const toItem = (row: { id: string; name: string; detail: string; resolved_at: string | null }) => ({
  id: row.id,
  name: row.name,
  detail: row.detail,
  resolved: row.resolved_at !== null,
});

export async function listMissing() {
  const supabase = await db();
  const [open, bought] = await Promise.all([
    supabase
      .from("missing_items")
      .select("id, name, detail, resolved_at")
      .is("resolved_at", null)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(500),
    supabase
      .from("missing_items")
      .select("id, name, detail, resolved_at")
      .not("resolved_at", "is", null)
      .order("resolved_at", { ascending: false })
      .order("id")
      .limit(10),
  ]);
  if (open.error) throw open.error;
  if (bought.error) throw bought.error;
  return { items: [...open.data, ...bought.data].map(toItem) };
}

export async function addMissing(input: { name: string; detail: string }) {
  const supabase = await db();
  const { data, error } = await supabase
    .from("missing_items")
    .insert({ ...input, created_by: await house() })
    .select("id, name, detail, resolved_at")
    .single();
  if (error) throw error;
  return toItem(data);
}

export async function setMissingResolved(input: { id: string; resolved: boolean }) {
  const supabase = await db();
  const { data, error } = await supabase
    .from("missing_items")
    .update({ resolved_at: input.resolved ? new Date().toISOString() : null })
    .eq("id", input.id)
    .select("id");
  if (error) throw error;
  if (data.length === 0) throw apiError(404, "Item não encontrado");
  return { ok: true };
}

export async function removeMissing(input: { id: string }) {
  const supabase = await db();
  const { error } = await supabase.from("missing_items").delete().eq("id", input.id);
  if (error) throw error;
  return { ok: true };
}
