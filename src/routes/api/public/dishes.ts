import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";
import { ArchiveDishInput, SaveDishInput } from "@/lib/store-schemas";
import { listDishes, saveDish, setDishArchived } from "@/lib/store.server";

const Dish = z.object({
  id: z.string(),
  name: z.string(),
  priceCents: z.number().int(),
  costCents: z.number().int().nullable(),
});

export const Route = createFileRoute("/api/public/dishes")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listDishes",
        public: true,
        output: z.object({ dishes: z.array(Dish) }),
        handler: () => listDishes(),
      }),
      apiPost({
        name: "saveDish",
        public: true,
        input: SaveDishInput,
        output: Dish,
        handler: ({ input }) => saveDish(input),
      }),
      apiPatch({
        name: "setDishArchived",
        public: true,
        input: ArchiveDishInput,
        output: z.object({ ok: z.boolean() }),
        handler: ({ input }) => setDishArchived(input),
      }),
    ),
  },
});
