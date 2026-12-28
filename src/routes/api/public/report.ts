import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { db, requireOwner } from "@/lib/access";
import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/report")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getReport",
        input: z.object({ timeZone: z.string().max(60), periodDays: z.number().int().min(1).max(90) }),
        output: z.object({
          // Twice the period, so the phone can compare it with the one before.
          days: z.array(
            z.object({
              day: z.string(),
              salesCount: z.number(),
              revenueCents: z.number(),
              costCents: z.number(),
            }),
          ),
          topDishes: z.array(z.object({ name: z.string(), quantity: z.number(), revenueCents: z.number() })),
        }),
        handler: async ({ input, request }) => {
          await requireOwner(request, "Só o dono pode ver o lucro");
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
            topDishes: top.data.map((d) => ({
              name: d.dish_name,
              quantity: d.quantity,
              revenueCents: d.revenue_cents,
            })),
          };
        },
      }),
    ),
  },
});
