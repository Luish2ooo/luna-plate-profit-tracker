import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";
import { AddMissingInput, IdInput, ResolveMissingInput } from "@/lib/store-schemas";
import { addMissing, listMissing, removeMissing, setMissingResolved } from "@/lib/store.server";

const Item = z.object({ id: z.string(), name: z.string(), detail: z.string(), resolved: z.boolean() });

export const Route = createFileRoute("/api/public/missing")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMissing",
        public: true,
        output: z.object({ items: z.array(Item) }),
        handler: () => listMissing(),
      }),
      apiPost({
        name: "addMissing",
        public: true,
        input: AddMissingInput,
        output: Item,
        handler: ({ input }) => addMissing(input),
      }),
      apiPatch({
        name: "setMissingResolved",
        public: true,
        input: ResolveMissingInput,
        output: z.object({ ok: z.boolean() }),
        handler: ({ input }) => setMissingResolved(input),
      }),
      apiDelete({
        name: "removeMissing",
        public: true,
        input: IdInput,
        output: z.object({ ok: z.boolean() }),
        handler: ({ input }) => removeMissing(input),
      }),
    ),
  },
});
