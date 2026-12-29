import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPut } from "@/lib/api-route";
import { SaveBusinessInput } from "@/lib/store-schemas";
import { getBusiness, saveBusiness } from "@/lib/store.server";

// What the receipt prints about the restaurant; cnpj comes formatted (00.000.000/0000-00) or empty.
const Business = z.object({
  name: z.string(),
  cnpj: z.string(),
  address: z.string(),
  phone: z.string(),
  footer: z.string(),
});

export const Route = createFileRoute("/api/public/business")({
  server: {
    handlers: apiHandlers(
      apiGet({ name: "getBusiness", public: true, output: Business, handler: () => getBusiness() }),
      apiPut({
        name: "saveBusiness",
        public: true,
        input: SaveBusinessInput,
        output: Business,
        handler: ({ input }) => saveBusiness(input),
      }),
    ),
  },
});
