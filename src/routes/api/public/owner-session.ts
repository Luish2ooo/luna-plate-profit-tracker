import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import {
  clearAttempts,
  createDevice,
  createSession,
  db,
  findDevice,
  hashSecret,
  OWNER_PASSWORD_MIN,
  passwordLimits,
  sameSecret,
  takeAttempts,
  toPerson,
  verifySecret,
} from "@/lib/access";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { PersonSchema } from "@/lib/api-schemas/person";

const OWNER_COLUMNS = "id, name, role, must_change, session_version, secret_hash";

export const Route = createFileRoute("/api/public/owner-session")({
  server: {
    handlers: apiHandlers(
      // The owner's password opens the app on a device; staff PINs work only on a device opened this way.
      apiPost({
        name: "ownerSignIn",
        public: true,
        input: z.object({ password: z.string().min(1).max(200), deviceToken: z.string().max(100).optional() }),
        output: z.object({ sessionToken: z.string(), deviceToken: z.string(), person: PersonSchema }),
        handler: async ({ input, request }) => {
          const admin = await db();
          const found = await admin.from("people").select(OWNER_COLUMNS).eq("role", "owner").maybeSingle();
          if (found.error) throw found.error;
          let owner = found.data;
          const limits = passwordLimits(owner?.id ?? "owner", request);
          await takeAttempts(limits);

          if (owner) {
            if (!(await verifySecret(input.password, owner.secret_hash))) throw apiError(403, "Senha incorreta.");
          } else {
            // First time: the password comes from the project's secret and is stored as a hash from here on.
            const first = process.env["OWNER_PASSWORD"] ?? "";
            if (first.length < OWNER_PASSWORD_MIN) throw apiError(409, "A senha do dono ainda não foi definida.");
            if (!(await sameSecret(input.password, first))) throw apiError(403, "Senha incorreta.");
            const created = await admin
              .from("people")
              .insert({ name: "Dono", role: "owner", secret_hash: await hashSecret(first) })
              .select(OWNER_COLUMNS)
              .single();
            if (created.error) throw created.error;
            owner = created.data;
          }
          await clearAttempts(limits);

          let deviceId = await findDevice(input.deviceToken);
          let deviceToken = input.deviceToken ?? "";
          if (!deviceId) ({ deviceId, deviceToken } = await createDevice());
          const sessionToken = await createSession(owner, deviceId);
          return { sessionToken, deviceToken, person: toPerson(owner) };
        },
      }),
    ),
  },
});
