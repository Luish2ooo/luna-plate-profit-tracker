import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { db, requireOwner } from "@/lib/access";
import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/devices")({
  server: {
    handlers: apiHandlers(
      // For a lost or stolen phone: every other device needs the owner's password again.
      apiDelete({
        name: "lockOtherDevices",
        output: z.object({ ok: z.boolean() }),
        handler: async ({ request }) => {
          const { deviceId } = await requireOwner(request);
          const admin = await db();
          const { error } = await admin.from("devices").delete().neq("id", deviceId);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
