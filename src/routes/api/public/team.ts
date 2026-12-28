import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { clearAttempts, db, hashSecret, newPin, pinLimits, requireOwner } from "@/lib/access";
import { apiDelete, apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";

// The PIN is shown to the owner once and never stored readable.
const NewCode = z.object({ id: z.string(), name: z.string(), pin: z.string() });

export const Route = createFileRoute("/api/public/team")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listStaff",
        output: z.object({ staff: z.array(z.object({ id: z.string(), name: z.string(), mustChange: z.boolean() })) }),
        handler: async ({ request }) => {
          await requireOwner(request);
          const admin = await db();
          const { data, error } = await admin
            .from("people")
            .select("id, name, must_change")
            .eq("role", "staff")
            .order("name")
            .order("id");
          if (error) throw error;
          return { staff: data.map((p) => ({ id: p.id, name: p.name, mustChange: p.must_change })) };
        },
      }),
      apiPost({
        name: "addStaff",
        input: z.object({ name: z.string().trim().min(1).max(40) }),
        output: NewCode,
        handler: async ({ input, request }) => {
          await requireOwner(request);
          const pin = newPin();
          const admin = await db();
          const { data, error } = await admin
            .from("people")
            .insert({ name: input.name, role: "staff", secret_hash: await hashSecret(pin), must_change: true })
            .select("id, name")
            .single();
          if (error) throw error;
          return { ...data, pin };
        },
      }),
      // A forgotten PIN: a new one for the owner to hand over, and the person's open sessions end.
      apiPatch({
        name: "resetStaffPin",
        input: z.object({ id: z.uuid() }),
        output: NewCode,
        handler: async ({ input, request }) => {
          await requireOwner(request);
          const pin = newPin();
          const admin = await db();
          const current = await admin
            .from("people")
            .select("session_version")
            .eq("id", input.id)
            .eq("role", "staff")
            .maybeSingle();
          if (current.error) throw current.error;
          if (!current.data) throw apiError(404, "Funcionário não encontrado");
          const { data, error } = await admin
            .from("people")
            .update({
              secret_hash: await hashSecret(pin),
              must_change: true,
              session_version: current.data.session_version + 1,
            })
            .eq("id", input.id)
            .eq("role", "staff")
            .select("id, name")
            .single();
          if (error) throw error;
          const ended = await admin.from("sessions").delete().eq("person_id", input.id);
          if (ended.error) throw ended.error;
          await clearAttempts(pinLimits(input.id));
          return { ...data, pin };
        },
      }),
      apiDelete({
        name: "removeStaff",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, request }) => {
          await requireOwner(request);
          const admin = await db();
          const { error } = await admin.from("people").delete().eq("id", input.id).eq("role", "staff");
          if (error) throw error;
          await clearAttempts(pinLimits(input.id));
          return { ok: true };
        },
      }),
    ),
  },
});
