import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { db, house } from "@/lib/access";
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
        public: true,
        input: z.object({ since: z.iso.datetime({ offset: true }) }),
        output: z.object({ sales: z.array(Sale) }),
        handler: async ({ input }) => {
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
        },
      }),
      // Prices and costs come from the database, never from the phone.
      apiPost({
        name: "registerSale",
        public: true,
        input: z.object({
          items: z
            .array(z.object({ dishId: z.uuid(), quantity: z.number().int().min(1).max(999) }))
            .min(1)
            .max(100),
          receivedCents: z.number().int().min(0).max(100_000_000),
        }),
        output: z.object({ id: z.string() }),
        handler: async ({ input }) => {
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
        },
      }),
      apiDelete({
        name: "cancelSale",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input }) => {
          const supabase = await db();
          const { data, error } = await supabase.rpc("cancel_sale", {
            _person: await house(),
            _is_owner: true,
            _sale_id: input.id,
          });
          if (error) throw error;
          if (!data) throw apiError(404, "Venda não encontrada");
          return { ok: true };
        },
      }),
    ),
  },
});
