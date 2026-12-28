import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatBRL, parseBRL, profitOf } from "@/lib/money";
import { dishesQuery, messageOf, settle } from "@/lib/queries";
import { archiveDishFn, saveDishFn } from "@/lib/store.functions";

export const Route = createFileRoute("/pratos")({
  head: () => ({
    meta: [
      { title: "Pratos · Luna Refeição" },
      { name: "description", content: "Cadastre e edite os pratos, preços e custos do Luna Refeição." },
      { property: "og:title", content: "Pratos · Luna Refeição" },
      { property: "og:description", content: "Cadastre e edite os pratos, preços e custos do Luna Refeição." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dishesQuery),
  component: Dishes,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

type Dish = { id: string; name: string; priceCents: number; costCents: number | null };
const asField = (cents: number) => formatBRL(cents).replace("R$ ", "");

function Dishes() {
  // The server's answer fills the first render, so the browser shows the same list while it refreshes.
  const { data } = useQuery({ ...dishesQuery, initialData: Route.useLoaderData() });
  // null is closed, "new" a blank form, a dish its edit form.
  const [editing, setEditing] = useState<Dish | "new" | null>(null);

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="text-2xl font-bold">Pratos</h1>
        <Button className="h-11 px-5 font-bold" onClick={() => setEditing("new")}>
          Novo prato
        </Button>
      </div>
      {data.dishes.length === 0 ? (
        <p className="text-muted-foreground mt-10 text-center">
          Seus pratos aparecem aqui, com o preço, o custo e o lucro de cada um.
        </p>
      ) : (
        <ul className="mt-4 grid gap-2">
          {data.dishes.map((dish) => (
            <li key={dish.id}>
              <button
                type="button"
                onClick={() => setEditing(dish)}
                className="bg-card grid min-h-[68px] w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-xl px-4 py-2 text-left"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[17px] font-semibold">{dish.name}</span>
                  <span className="text-muted-foreground block truncate tabular-nums">
                    Custo {formatBRL(dish.costCents ?? 0)} · Lucro{" "}
                    {formatBRL(profitOf(dish.priceCents, dish.costCents ?? 0))}
                  </span>
                </span>
                <span className="text-[17px] font-bold tabular-nums">{formatBRL(dish.priceCents)}</span>
                <ChevronRight className="text-muted-foreground size-5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {editing ? (
        <DishForm key={editing === "new" ? "new" : editing.id} dish={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      ) : null}
    </main>
  );
}

function DishForm({ dish, onClose }: { dish: Dish | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const saveDish = useServerFn(saveDishFn);
  const archiveDish = useServerFn(archiveDishFn);
  const [name, setName] = useState(dish?.name ?? "");
  const [price, setPrice] = useState(dish ? asField(dish.priceCents) : "");
  const [cost, setCost] = useState(dish ? asField(dish.costCents ?? 0) : "");
  const [problem, setProblem] = useState<string | null>(null);

  const priceCents = parseBRL(price);
  const costCents = cost.trim() === "" ? 0 : parseBRL(cost);
  const reload = () => queryClient.invalidateQueries({ queryKey: dishesQuery.queryKey });

  const save = useMutation({
    mutationFn: (input: { name: string; priceCents: number; costCents: number }) =>
      settle(saveDish({ data: { ...(dish ? { id: dish.id } : {}), ...input } })),
    onSuccess: async () => {
      await reload();
      onClose();
    },
    onError: (e) => setProblem(messageOf(e)),
  });
  const archive = useMutation({
    mutationFn: (archived: boolean) => settle(archiveDish({ data: { id: dish?.id ?? "", archived } })),
    onSuccess: async (_, archived) => {
      await reload();
      if (!archived) return;
      toast("Prato removido", { action: { label: "Desfazer", onClick: () => archive.mutate(false) } });
      onClose();
    },
    onError: (e) => {
      setProblem(messageOf(e));
      toast.error(messageOf(e));
    },
  });
  const busy = save.isPending || archive.isPending;

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-md">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return setProblem("Escreva o nome do prato.");
            if (!priceCents) return setProblem("Informe o preço, por exemplo 25,00.");
            if (costCents === null) return setProblem("Informe o custo, por exemplo 12,50.");
            setProblem(null);
            save.mutate({ name: name.trim(), priceCents, costCents });
          }}
        >
          <DialogHeader>
            <DialogTitle>{dish ? "Editar prato" : "Novo prato"}</DialogTitle>
            <DialogDescription className="sr-only">Nome, preço de venda e custo do prato</DialogDescription>
          </DialogHeader>
          <label className="grid gap-1.5">
            <span className="font-semibold">Nome</span>
            <Input autoFocus={!dish} maxLength={80} placeholder="Ex.: Prato feito de frango" value={name} onChange={(e) => setName(e.target.value)} className="h-12" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1.5">
              <span className="font-semibold">Preço de venda</span>
              <Input inputMode="decimal" placeholder="25,00" value={price} onChange={(e) => setPrice(e.target.value)} className="h-12" />
            </label>
            <label className="grid gap-1.5">
              <span className="font-semibold">Custo do prato</span>
              <Input inputMode="decimal" placeholder="12,00" value={cost} onChange={(e) => setCost(e.target.value)} className="h-12" />
            </label>
          </div>
          {priceCents && costCents !== null ? (
            <div className="bg-night text-night-foreground flex items-baseline justify-between rounded-xl px-4 py-3">
              <span>Lucro por prato</span>
              <span className="text-moon text-3xl font-bold tabular-nums">{formatBRL(profitOf(priceCents, costCents))}</span>
            </div>
          ) : null}
          {problem ? <p role="alert" className="text-destructive text-sm">{problem}</p> : null}
          <Button type="submit" className="h-14 text-[17px] font-bold" disabled={busy}>
            {save.isPending ? "Salvando…" : "Salvar prato"}
          </Button>
          {dish ? (
            <Button type="button" variant="ghost" className="text-destructive hover:text-destructive h-11" disabled={busy} onClick={() => archive.mutate(true)}>
              Remover prato
            </Button>
          ) : null}
        </form>
      </DialogContent>
    </Dialog>
  );
}
