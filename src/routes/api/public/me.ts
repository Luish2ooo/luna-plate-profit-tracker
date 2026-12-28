import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import {
  clearAttempts,
  db,
  hashSecret,
  OWNER_PASSWORD_MIN,
  passwordLimits,
  PIN_PATTERN,
  pinLimits,
  requireOwner,
  requireSession,
  takeAttempts,
  verifySecret,
} from "@/lib/access";
import { apiDelete, apiError, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { PersonSchema } from "@/lib/api-schemas/person";

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        output: PersonSchema,
        handler: async ({ request }) => (await requireSession(request)).person,
      }),
      // The owner changes the password, a staff member their PIN. Every other session of that person ends.
      apiPatch({
        name: "changeSecret",
        input: z.object({ current: z.string().min(1).max(200), next: z.string().min(1).max(200) }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, request }) => {
          const { person, sessionId } = await requireSession(request);
          const owner = person.role === "owner";
          if (owner && input.next.length < OWNER_PASSWORD_MIN) {
            throw apiError(400, `A senha precisa ter pelo menos ${OWNER_PASSWORD_MIN} caracteres.`);
          }
          if (!owner && !PIN_PATTERN.test(input.next)) throw apiError(400, "O código precisa ter 4 números.");
          const limits = owner ? passwordLimits(person.id, request) : pinLimits(person.id);
          await takeAttempts(limits);
          const admin = await db();
          const stored = await admin.from("people").select("secret_hash, session_version").eq("id", person.id).single();
          if (stored.error) throw stored.error;
          if (!(await verifySecret(input.current, stored.data.secret_hash))) {
            throw apiError(403, owner ? "Senha atual incorreta." : "Código atual incorreto.");
          }
          if (input.next === input.current) {
            throw apiError(400, owner ? "Escolha uma senha diferente da atual." : "Escolha um código diferente do atual.");
          }
          const version = stored.data.session_version + 1;
          const saved = await admin
            .from("people")
            .update({ secret_hash: await hashSecret(input.next), must_change: false, session_version: version })
            .eq("id", person.id);
          if (saved.error) throw saved.error;
          const kept = await admin.from("sessions").update({ session_version: version }).eq("id", sessionId);
          if (kept.error) throw kept.error;
          const ended = await admin.from("sessions").delete().eq("person_id", person.id).neq("id", sessionId);
          if (ended.error) throw ended.error;
          await clearAttempts(limits);
          return { ok: true };
        },
      }),
      // Erases the whole restaurant: dishes, sales, stock list, team and unlocked devices.
      apiDelete({
        name: "deleteAccount",
        output: z.object({ ok: z.boolean() }),
        handler: async ({ request }) => {
          await requireOwner(request, "Só o dono pode apagar os dados");
          const admin = await db();
          for (const result of [
            await admin.from("sales").delete().not("id", "is", null),
            await admin.from("missing_items").delete().not("id", "is", null),
            await admin.from("dishes").delete().not("id", "is", null),
            await admin.from("devices").delete().not("id", "is", null),
            await admin.from("people").delete().not("id", "is", null),
            await admin.from("sign_in_attempts").delete().not("key", "is", null),
          ]) {
            if (result.error) throw result.error;
          }
          return { ok: true };
        },
      }),
    ),
  },
});
