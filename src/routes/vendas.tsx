import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBRL } from "@/lib/money";
import { messageOf, settle } from "@/lib/queries";
import { cancelSaleFn, fetchSales } from "@/lib/store.functions";

export const Route = createFileRoute("/vendas")({
  head: () => ({
    meta: [
      { title: "Vendas de hoje · Luna Refeição" },
      { name: "description", content: "As vendas registradas hoje no Luna Refeição." },
      { property: "og:title", content: "Vendas de hoje · Luna Refeição" },
      { property: "og:description", content: "As vendas registradas hoje no Luna Refeição." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TodaySales,
});

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
};

function TodaySales() {
  const queryClient = useQueryClient();
  const loadSales = useServerFn(fetchSales);
  const cancelSale = useServerFn(cancelSaleFn);
  // "Today" is the day on this device's clock, so it is read in the browser.
  const sales = useQuery({ queryKey: ["sales", "today"], queryFn: () => loadSales({ data: { since: startOfToday() } }) });
  const [asking, setAsking] = useState<string | null>(null);
  const cancel = useMutation({
    mutationFn: (id: string) => settle(cancelSale({ data: { id } })),
    onSettled: () => {
      setAsking(null);
      void queryClient.invalidateQueries({ queryKey: ["sales"] });
      void queryClient.invalidateQueries({ queryKey: ["report"] });
    },
  });
  const list = sales.data?.sales ?? [];
  const total = list.reduce((sum, s) => sum + s.totalCents, 0);

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="text-2xl font-bold">Vendas de hoje</h1>
        <Button asChild variant="outline" className="h-11">
          <Link to="/dados-da-nota">Dados da nota</Link>
        </Button>
      </div>
      {sales.isError ? (
        <div role="alert" className="mt-4">
          <p className="text-destructive">Não foi possível carregar as vendas.</p>
          <Button variant="outline" className="mt-2 h-11" onClick={() => void sales.refetch()}>
            Tentar de novo
          </Button>
        </div>
      ) : null}
      {cancel.error ? <p role="alert" className="text-destructive mt-4">{messageOf(cancel.error)}</p> : null}
      {sales.isPending ? (
        <div className="mt-4 grid gap-2">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : null}
      {sales.data && list.length === 0 ? (
        <p className="text-muted-foreground mt-10 text-center">As vendas de hoje aparecem aqui.</p>
      ) : null}
      {list.length > 0 ? (
        <>
          <p className="mt-4 text-4xl font-bold tabular-nums">{formatBRL(total)}</p>
          <p className="text-muted-foreground">{list.length === 1 ? "1 venda" : `${list.length} vendas`}</p>
          <ul className="mt-4 grid gap-2">
            {list.map((sale) => (
              <li key={sale.id} className="bg-card rounded-xl p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-muted-foreground">
                    {new Date(sale.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                  <span className="text-[17px] font-bold tabular-nums">{formatBRL(sale.totalCents)}</span>
                </div>
                <p className="mt-1">{sale.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</p>
                <div className="flex justify-end gap-1">
                  <Button asChild variant="ghost" className="text-primary hover:text-primary h-11">
                    <Link to="/nota/$id" params={{ id: sale.id }}>
                      Imprimir nota
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    className="text-destructive hover:text-destructive h-11"
                    disabled={cancel.isPending}
                    onClick={() => (asking === sale.id ? cancel.mutate(sale.id) : setAsking(sale.id))}
                  >
                    {asking === sale.id ? "Clique de novo para cancelar" : "Cancelar venda"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </main>
  );
}
