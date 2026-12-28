import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { db, requireMember } from "@/lib/access";
import { apiDelete, apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";

const Item = z.object({ id: z.string(), name: z.string(), detail: z.string(), resolved: z.boolean() });

const toItem = (row: { id: string; name: string; detail: string; resolved_at: string | null }) => ({
  id: row.id,
  name: row.name,
  detail: row.detail,
  resolved: row.resolved_at !== null,
});

export const Route = createFileRoute("/api/public/missing")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMissing",
        output: z.object({ items: z.array(Item) }),
        handler: async ({ request }) => {
          await requireMember(request);
          const supabase = await db();
          const [open, bought] = await Promise.all([
            supabase
              .from("missing_items")
              .select("id, name, detail, resolved_at")
              .is("resolved_at", null)
              .order("created_at", { ascending: false })
              .order("id")
              .limit(500),
            supabase
              .from("missing_items")
              .select("id, name, detail, resolved_at")
              .not("resolved_at", "is", null)
              .order("resolved_at", { ascending: false })
              .order("id")
              .limit(10),
          ]);
          if (open.error) throw open.error;
          if (bought.error) throw bought.error;
          return { items: [...open.data, ...bought.data].map(toItem) };
        },
      }),
      apiPost({
        name: "addMissing",
        input: z.object({ name: z.string().trim().min(1).max(80), detail: z.string().trim().max(80) }),
        output: Item,
        handler: async ({ input, request }) => {
          const { person } = await requireMember(request);
          const supabase = await db();
          const { data, error } = await supabase
            .from("missing_items")
            .insert({ ...input, created_by: person.id })
            .select("id, name, detail, resolved_at")
            .single();
          if (error) throw error;
          return toItem(data);
        },
      }),
      apiPatch({
        name: "setMissingResolved",
        input: z.object({ id: z.uuid(), resolved: z.boolean() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, request }) => {
          await requireMember(request);
          const supabase = await db();
          const { data, error } = await supabase
            .from("missing_items")
            .update({ resolved_at: input.resolved ? new Date().toISOString() : null })
            .eq("id", input.id)
            .select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(404, "Item não encontrado");
          return { ok: true };
        },
      }),
      apiDelete({
        name: "removeMissing",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, request }) => {
          await requireMember(request);
          const supabase = await db();
          const { error } = await supabase.from("missing_items").delete().eq("id", input.id);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
