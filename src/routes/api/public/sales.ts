import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { IdInput, ListSalesInput, RegisterSaleInput } from "@/lib/store-schemas";
import { cancelSale, listSales, registerSale } from "@/lib/store.server";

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
        input: ListSalesInput,
        output: z.object({ sales: z.array(Sale) }),
        handler: ({ input }) => listSales(input),
      }),
      apiPost({
        name: "registerSale",
        public: true,
        input: RegisterSaleInput,
        output: z.object({ id: z.string() }),
        handler: ({ input }) => registerSale(input),
      }),
      apiDelete({
        name: "cancelSale",
        public: true,
        input: IdInput,
        output: z.object({ ok: z.boolean() }),
        handler: ({ input }) => cancelSale(input),
      }),
    ),
  },
});
