import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";

const Member = z.object({ userId: z.string(), email: z.string(), role: z.enum(["owner", "staff", "pending"]) });

export const Route = createFileRoute("/api/public/team")({
  server: {
    handlers: apiHandlers(
      // Row access rules give the owner everyone and anyone else only themselves.
      apiGet({
        name: "listTeam",
        output: z.object({ members: z.array(Member) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("user_roles")
            .select("user_id, email, role")
            .order("created_at");
          if (error) throw error;
          return { members: data.map((m) => ({ userId: m.user_id, email: m.email, role: m.role })) };
        },
      }),
      apiPatch({
        name: "setMemberRole",
        input: z.object({ userId: z.uuid(), role: z.enum(["staff", "pending"]) }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("user_roles")
            .update({ role: input.role })
            .eq("user_id", input.userId)
            .select("user_id");
          if (error) throw error;
          if (data.length === 0) throw apiError(403, "Só o dono pode fazer isso");
          return { ok: true };
        },
      }),
      apiDelete({
        name: "removeMember",
        input: z.object({ userId: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("user_roles")
            .delete()
            .eq("user_id", input.userId)
            .select("user_id");
          if (error) throw error;
          if (data.length === 0) throw apiError(403, "Só o dono pode fazer isso");
          return { ok: true };
        },
      }),
    ),
  },
});
