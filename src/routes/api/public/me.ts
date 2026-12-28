import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPost } from "@/lib/api-route";

const Role = z.enum(["owner", "staff", "pending"]);

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      // The first account becomes the owner; later ones wait for the owner's approval.
      apiPost({
        name: "joinRestaurant",
        output: z.object({ userId: z.string(), role: Role }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase.rpc("join_restaurant");
          if (error) throw error;
          return { userId, role: data };
        },
      }),
      // Deleting the owner's account erases the whole restaurant, so nobody can inherit its figures.
      apiDelete({
        name: "deleteAccount",
        output: z.object({ ok: z.boolean() }),
        handler: async ({ userId }) => {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: member, error } = await supabaseAdmin
            .from("user_roles")
            .select("role")
            .eq("user_id", userId)
            .maybeSingle();
          if (error) throw error;
          if (member?.role === "owner") {
            for (const result of [
              await supabaseAdmin.from("sales").delete().not("id", "is", null),
              await supabaseAdmin.from("missing_items").delete().not("id", "is", null),
              await supabaseAdmin.from("dishes").delete().not("id", "is", null),
              await supabaseAdmin.from("user_roles").delete().not("user_id", "is", null),
            ]) {
              if (result.error) throw result.error;
            }
          }
          const removed = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (removed.error) {
            console.error("deleteAccount failed", removed.error);
            throw apiError(500, "Não foi possível excluir a conta");
          }
          return { ok: true };
        },
      }),
    ),
  },
});
