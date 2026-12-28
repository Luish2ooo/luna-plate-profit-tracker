import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { db, requireMember, requireOwner } from "@/lib/access";
import { apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";

const OWNER_ONLY = "Só o dono pode editar os pratos";

const Dish = z.object({
  id: z.string(),
  name: z.string(),
  priceCents: z.number().int(),
  // Null for staff: only the owner's answer reads the cost table.
  costCents: z.number().int().nullable(),
});

export const Route = createFileRoute("/api/public/dishes")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listDishes",
        output: z.object({ dishes: z.array(Dish) }),
        handler: async ({ request }) => {
          const { person } = await requireMember(request);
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
              costCents: person.role === "owner" ? (d.dish_costs?.cost_cents ?? null) : null,
            })),
          };
        },
      }),
      apiPost({
        name: "saveDish",
        input: z.object({
          id: z.uuid().optional(),
          name: z.string().trim().min(1).max(80),
          priceCents: z.number().int().positive().max(10_000_000),
          costCents: z.number().int().min(0).max(10_000_000),
        }),
        output: Dish,
        handler: async ({ input, request }) => {
          await requireOwner(request, OWNER_ONLY);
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
        },
      }),
      apiPatch({
        name: "setDishArchived",
        input: z.object({ id: z.uuid(), archived: z.boolean() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, request }) => {
          await requireOwner(request, OWNER_ONLY);
          const supabase = await db();
          const { data, error } = await supabase
            .from("dishes")
            .update({ archived_at: input.archived ? new Date().toISOString() : null })
            .eq("id", input.id)
            .select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(404, "Prato não encontrado");
          return { ok: true };
        },
      }),
    ),
  },
});
