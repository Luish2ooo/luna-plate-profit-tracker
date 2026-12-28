import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ReportInput } from "@/lib/store-schemas";
import { getReport } from "@/lib/store.server";

export const Route = createFileRoute("/api/public/report")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getReport",
        public: true,
        input: ReportInput,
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
        handler: ({ input }) => getReport(input),
      }),
    ),
  },
});
