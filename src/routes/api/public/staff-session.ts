import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { clearAttempts, createSession, db, findDevice, pinLimits, takeAttempts, toPerson, verifySecret } from "@/lib/access";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { PersonSchema } from "@/lib/api-schemas/person";

const LOCKED = "Este aparelho precisa da senha do dono.";

export const Route = createFileRoute("/api/public/staff-session")({
  server: {
    handlers: apiHandlers(
      // Names to pick from, shown only on a device the owner opened.
      apiGet({
        name: "listSignInNames",
        public: true,
        input: z.object({ deviceToken: z.string().max(100) }),
        output: z.object({ staff: z.array(z.object({ id: z.string(), name: z.string() })) }),
        handler: async ({ input }) => {
          if (!(await findDevice(input.deviceToken))) throw apiError(403, LOCKED);
          const admin = await db();
          const { data, error } = await admin.from("people").select("id, name").eq("role", "staff").order("name").order("id");
          if (error) throw error;
          return { staff: data };
        },
      }),
      apiPost({
        name: "staffSignIn",
        public: true,
        input: z.object({ deviceToken: z.string().max(100), personId: z.uuid(), pin: z.string().min(1).max(20) }),
        output: z.object({ sessionToken: z.string(), person: PersonSchema }),
        handler: async ({ input }) => {
          const deviceId = await findDevice(input.deviceToken);
          if (!deviceId) throw apiError(403, LOCKED);
          const limits = pinLimits(input.personId);
          await takeAttempts(limits);
          const admin = await db();
          const { data: person, error } = await admin
            .from("people")
            .select("id, name, role, must_change, session_version, secret_hash")
            .eq("id", input.personId)
            .eq("role", "staff")
            .maybeSingle();
          if (error) throw error;
          if (!person || !(await verifySecret(input.pin, person.secret_hash))) throw apiError(403, "Código incorreto.");
          await clearAttempts(limits);
          return { sessionToken: await createSession(person, deviceId), person: toPerson(person) };
        },
      }),
    ),
  },
});
