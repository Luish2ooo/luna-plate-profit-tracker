import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { db, requireSession } from "@/lib/access";
import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/session")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "signOut",
        output: z.object({ ok: z.boolean() }),
        handler: async ({ request }) => {
          const { sessionId } = await requireSession(request);
          const admin = await db();
          const { error } = await admin.from("sessions").delete().eq("id", sessionId);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
