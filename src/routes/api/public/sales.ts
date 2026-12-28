import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { db, requireMember } from "@/lib/access";
import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const Sale = z.object({
  id: z.string(),
  totalCents: z.number().int(),
  receivedCents: z.number().int(),
  createdAt: z.iso.datetime({ offset: true }),
  items: z.array(z.object({ name: z.string(), quantity: z.number().int() })),
});

export const Route = createFileRoute("/api/public/sales")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listSales",
        input: z.object({ since: z.iso.datetime({ offset: true }) }),
        output: z.object({ sales: z.array(Sale) }),
        handler: async ({ input, request }) => {
          const { person } = await requireMember(request);
          const supabase = await db();
          // The owner sees every sale, staff only their own.
          let query = supabase
            .from("sales")
            .select("id, total_cents, received_cents, created_at, sale_items(dish_name, quantity)")
            .gte("created_at", input.since);
          if (person.role !== "owner") query = query.eq("sold_by", person.id);
          const { data, error } = await query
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
        },
      }),
      // Prices and costs come from the database, never from the phone.
      apiPost({
        name: "registerSale",
        input: z.object({
          items: z
            .array(z.object({ dishId: z.uuid(), quantity: z.number().int().min(1).max(999) }))
            .min(1)
            .max(100),
          receivedCents: z.number().int().min(0).max(100_000_000),
        }),
        output: z.object({ id: z.string() }),
        handler: async ({ input, request }) => {
          const { person } = await requireMember(request);
          const supabase = await db();
          const { data, error } = await supabase.rpc("register_sale", {
            _person: person.id,
            _items: input.items.map((i) => ({ dish_id: i.dishId, quantity: i.quantity })),
            _received_cents: input.receivedCents,
          });
          if (error) {
            if (error.message === "insufficient_payment") throw apiError(400, "O valor recebido é menor que o total");
            if (error.message === "invalid_items") throw apiError(409, "Um prato mudou. Confira o pedido");
            throw error;
          }
          return { id: data };
        },
      }),
      apiDelete({
        name: "cancelSale",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, request }) => {
          const { person } = await requireMember(request);
          const supabase = await db();
          const { data, error } = await supabase.rpc("cancel_sale", {
            _person: person.id,
            _is_owner: person.role === "owner",
            _sale_id: input.id,
          });
          if (error) throw error;
          if (!data) throw apiError(403, "Só o dono pode cancelar esta venda");
          return { ok: true };
        },
      }),
    ),
  },
});
