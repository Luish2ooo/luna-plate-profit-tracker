import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CircleCheck, Circle, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { messageOf, missingQuery, settle } from "@/lib/queries";
import { addMissingFn, removeMissingFn, resolveMissingFn } from "@/lib/store.functions";

export const Route = createFileRoute("/estoque")({
  head: () => ({
    meta: [
      { title: "Estoque · Luna Refeição" },
      { name: "description", content: "A lista do que está faltando no estoque do Luna Refeição." },
      { property: "og:title", content: "Estoque · Luna Refeição" },
      { property: "og:description", content: "A lista do que está faltando no estoque do Luna Refeição." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(missingQuery),
  component: Stock,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Stock() {
  const queryClient = useQueryClient();
  // The server's answer fills the first render, so the browser shows the same list while it refreshes.
  const { data } = useQuery({ ...missingQuery, initialData: Route.useLoaderData() });
  const addMissing = useServerFn(addMissingFn);
  const resolveMissing = useServerFn(resolveMissingFn);
  const removeMissing = useServerFn(removeMissingFn);
  const [name, setName] = useState("");
  const [detail, setDetail] = useState("");

  const reload = () => queryClient.invalidateQueries({ queryKey: missingQuery.queryKey });
  const onError = (e: unknown) => void toast.error(messageOf(e));

  const add = useMutation({
    mutationFn: (item: { name: string; detail: string }) => settle(addMissing({ data: item })),
    onSuccess: reload,
    onError,
  });
  const resolve = useMutation({
    mutationFn: (item: { id: string; resolved: boolean }) => settle(resolveMissing({ data: item })),
    onSuccess: async (_, item) => {
      await reload();
      if (item.resolved) {
        toast("Marcado como comprado", {
          action: { label: "Desfazer", onClick: () => resolve.mutate({ id: item.id, resolved: false }) },
        });
      }
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: (item: { id: string; name: string; detail: string }) => settle(removeMissing({ data: { id: item.id } })),
    onSuccess: async (_, item) => {
      await reload();
      toast("Item apagado", {
        action: { label: "Desfazer", onClick: () => add.mutate({ name: item.name, detail: item.detail }) },
      });
    },
    onError,
  });

  const open = data.items.filter((i) => !i.resolved).length;

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="text-2xl font-bold">Estoque</h1>
      <form
        className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || add.isPending) return;
          add.mutate(
            { name: name.trim(), detail: detail.trim() },
            {
              onSuccess: () => {
                setName("");
                setDetail("");
              },
            },
          );
        }}
      >
        <Input
          aria-label="O que está faltando"
          placeholder="O que está faltando?"
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="bg-card h-12"
        />
        <Input
          aria-label="Quantidade"
          placeholder="Quanto? Ex.: 5 kg"
          maxLength={80}
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          className="bg-card h-12"
        />
        <Button type="submit" className="h-12 px-6 font-bold" disabled={!name.trim() || add.isPending}>
          Anotar
        </Button>
      </form>

      <h2 className="mt-6 text-[17px] font-bold">
        {open === 0 ? "Nada faltando" : open === 1 ? "1 item para comprar" : `${open} itens para comprar`}
      </h2>
      <ul className="mt-3 grid gap-2">
        {data.items.map((item) => (
          <li
            key={item.id}
            className={`grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-xl ${item.resolved ? "" : "bg-card"}`}
          >
            <button
              type="button"
              role="checkbox"
              aria-checked={item.resolved}
              aria-label={item.resolved ? `Voltar ${item.name} para a lista` : `Marcar ${item.name} como comprado`}
              onClick={() => resolve.mutate({ id: item.id, resolved: !item.resolved })}
              className="grid min-h-[60px] min-w-0 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-3 py-2 text-left"
            >
              {item.resolved ? (
                <CircleCheck className="text-muted-foreground size-7" aria-hidden />
              ) : (
                <Circle className="text-primary size-7" aria-hidden />
              )}
              <span className="min-w-0">
                <span
                  className={`block truncate text-[17px] ${item.resolved ? "text-muted-foreground line-through" : "font-semibold"}`}
                >
                  {item.name}
                </span>
                {item.detail ? <span className="text-muted-foreground block truncate">{item.detail}</span> : null}
              </span>
            </button>
            <button
              type="button"
              aria-label={`Apagar ${item.name}`}
              onClick={() => remove.mutate(item)}
              className="text-muted-foreground hover:text-destructive flex size-12 cursor-pointer items-center justify-center"
            >
              <Trash2 className="size-5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
