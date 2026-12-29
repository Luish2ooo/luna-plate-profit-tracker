import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { IdInput } from "@/lib/store-schemas";

export const Route = createFileRoute("/api/public/receipt")({
  server: {
    handlers: apiHandlers(
      // The phone opens the sale's receipt page in the browser, which prints it on 58 mm paper.
      apiGet({
        name: "getReceiptLink",
        public: true,
        input: IdInput,
        output: z.object({ url: z.string() }),
        handler: ({ input, request }) => {
          const site = process.env["LOVABLE_SITE_URL"] ?? new URL(request.url).origin;
          return { url: `${site.replace(/\/$/, "")}/nota/${input.id}` };
        },
      }),
    ),
  },
});
