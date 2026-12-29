import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Minus, Moon, Plus } from "lucide-react";
import { useState } from "react";

import { ChangeMoney } from "@/components/change-money";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { changeFor, formatBRL, parseBRL } from "@/lib/money";
import { dishesQuery, messageOf, settle } from "@/lib/queries";
import { cancelSaleFn, registerSaleFn } from "@/lib/store.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Caixa · Luna Refeição" },
      { name: "description", content: "Registre as vendas do Luna Refeição e veja o troco na hora." },
      { property: "og:title", content: "Caixa · Luna Refeição" },
      { property: "og:description", content: "Registre as vendas do Luna Refeição e veja o troco na hora." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dishesQuery),
  component: Register,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const NOTES = [2000, 5000, 10000, 20000];
const tabular = "tabular-nums";

function Register() {
  // The server's answer fills the first render, so the browser shows the same list while it refreshes.
  const { data } = useQuery({ ...dishesQuery, initialData: Route.useLoaderData() });
  const [cart, setCart] = useState<Record<string, number>>({});
  const [paying, setPaying] = useState(false);

  const lines = data.dishes.flatMap((dish) => {
    const quantity = cart[dish.id] ?? 0;
    return quantity > 0 ? [{ dish, quantity }] : [];
  });
  const count = lines.reduce((sum, l) => sum + l.quantity, 0);
  const totalCents = lines.reduce((sum, l) => sum + l.quantity * l.dish.priceCents, 0);

  const add = (id: string, delta: number) =>
    setCart((current) => {
      const quantity = Math.min(999, (current[id] ?? 0) + delta);
      const next = { ...current, [id]: quantity };
      if (quantity <= 0) delete next[id];
      return next;
    });

  if (data.dishes.length === 0) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Caixa</h1>
        <p className="text-muted-foreground mt-2">Cadastre seus pratos e preços para começar a vender.</p>
        <Button asChild className="mt-6 h-12 px-6 text-base">
          <Link to="/pratos">Cadastrar primeiro prato</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto grid max-w-5xl gap-6 px-4 py-6 pb-44 md:pb-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section>
        <h1 className="text-2xl font-bold">Caixa</h1>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {data.dishes.map((dish) => {
            const quantity = cart[dish.id] ?? 0;
            return (
              <li
                key={dish.id}
                className={`bg-card grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-xl border-2 ${quantity ? "border-primary" : "border-card"}`}
              >
                <button
                  type="button"
                  aria-label={`Adicionar ${dish.name}, ${formatBRL(dish.priceCents)}`}
                  onClick={() => add(dish.id, 1)}
                  className="min-h-[68px] min-w-0 cursor-pointer px-4 py-2 text-left"
                >
                  <span className="block truncate text-[17px] font-semibold">{dish.name}</span>
                  <span className={`text-muted-foreground ${tabular}`}>{formatBRL(dish.priceCents)}</span>
                </button>
                <div className="flex items-center gap-1 pr-2">
                  {quantity > 0 ? (
                    <>
                      <button
                        type="button"
                        aria-label={`Tirar um ${dish.name}`}
                        onClick={() => add(dish.id, -1)}
                        className="bg-secondary flex size-11 cursor-pointer items-center justify-center rounded-full"
                      >
                        <Minus className="size-5" aria-hidden />
                      </button>
                      <span className={`min-w-8 text-center text-xl font-bold ${tabular}`}>{quantity}</span>
                    </>
                  ) : null}
                  <button
                    type="button"
                    aria-label={`Mais um ${dish.name}`}
                    onClick={() => add(dish.id, 1)}
                    className="bg-primary text-primary-foreground flex size-11 cursor-pointer items-center justify-center rounded-full"
                  >
                    <Plus className="size-5" aria-hidden />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <aside
        aria-label="Pedido"
        className="bg-night text-night-foreground fixed inset-x-3 bottom-[4.5rem] z-30 rounded-2xl p-4 shadow-lg md:bottom-4 lg:sticky lg:inset-x-auto lg:top-6 lg:bottom-auto lg:self-start lg:shadow-none"
      >
        {lines.length > 0 ? (
          <ul className="mb-3 hidden gap-1 text-sm lg:grid">
            {lines.map((l) => (
              <li key={l.dish.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <span className="truncate">
                  {l.quantity}× {l.dish.name}
                </span>
                <span className={tabular}>{formatBRL(l.quantity * l.dish.priceCents)}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="min-w-0">
            <p className="text-night-foreground/80 flex items-center gap-3 text-sm">
              {count === 0 ? "Toque nos pratos" : count === 1 ? "1 item" : `${count} itens`}
              {count > 0 ? (
                <button type="button" onClick={() => setCart({})} className="text-moon cursor-pointer font-semibold">
                  Limpar
                </button>
              ) : null}
            </p>
            <p className={`text-3xl font-bold ${tabular}`}>{formatBRL(totalCents)}</p>
          </div>
          <button
            type="button"
            disabled={count === 0}
            onClick={() => setPaying(true)}
            className="bg-moon text-moon-foreground min-h-14 cursor-pointer rounded-xl px-6 text-[17px] font-bold disabled:cursor-not-allowed disabled:opacity-40"
          >
            Receber
          </button>
        </div>
      </aside>

      {paying ? (
        <Payment
          totalCents={totalCents}
          items={lines.map((l) => ({ dishId: l.dish.id, quantity: l.quantity }))}
          onSold={() => setCart({})}
          onClose={() => setPaying(false)}
        />
      ) : null}
    </main>
  );
}

function Payment(props: {
  totalCents: number;
  items: { dishId: string; quantity: number }[];
  onSold: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const registerSale = useServerFn(registerSaleFn);
  const cancelSale = useServerFn(cancelSaleFn);
  // The total is kept from when the sheet opened: the cart empties once the sale is saved.
  const [totalCents] = useState(props.totalCents);
  const [text, setText] = useState("");
  const [done, setDone] = useState<{ id: string; change: number; undone: boolean } | null>(null);

  const received = text.trim() === "" ? 0 : parseBRL(text);
  const change = received === null ? null : changeFor(totalCents, received);
  const ready = change !== null && change >= 0;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["sales"] });
    void queryClient.invalidateQueries({ queryKey: ["report"] });
  };
  const sell = useMutation({
    mutationFn: () => settle(registerSale({ data: { items: props.items, receivedCents: received ?? 0 } })),
    onSuccess: ({ id }) => {
      setDone({ id, change: change ?? 0, undone: false });
      props.onSold();
      refresh();
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: ["dishes"] }),
  });
  const undo = useMutation({
    mutationFn: (id: string) => settle(cancelSale({ data: { id } })),
    onSuccess: () => {
      setDone((d) => (d ? { ...d, undone: true } : d));
      refresh();
    },
  });
  const error = sell.error ?? undo.error;

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className="max-h-[95vh] overflow-y-auto sm:max-w-md">
        {done ? (
          <>
            <DialogHeader>
              <DialogTitle>{done.undone ? "Venda cancelada" : "Venda registrada"}</DialogTitle>
              <DialogDescription className="sr-only">Resultado da venda</DialogDescription>
            </DialogHeader>
            <div className="bg-night text-night-foreground grid justify-items-center gap-3 rounded-2xl px-4 py-8">
              <Moon className="text-moon size-10 fill-current" aria-hidden />
              <p className="text-[17px]">
                {done.undone ? "Devolva o dinheiro ao cliente" : done.change > 0 ? "Entregue de troco" : "Sem troco"}
              </p>
              <p className={`text-moon text-5xl font-bold ${tabular}`}>
                {formatBRL(done.undone ? totalCents : done.change)}
              </p>
              {!done.undone && done.change > 0 ? <ChangeMoney cents={done.change} /> : null}
            </div>
            {error ? <p role="alert" className="text-destructive text-sm">{messageOf(error)}</p> : null}
            <Button className="h-14 text-[17px] font-bold" onClick={props.onClose}>
              Próxima venda
            </Button>
            {done.undone ? null : (
              <Button asChild variant="outline" className="h-12 text-[17px]">
                <Link to="/nota/$id" params={{ id: done.id }}>
                  Imprimir nota
                </Link>
              </Button>
            )}
            {done.undone ? null : (
              <Button
                variant="ghost"
                className="text-destructive hover:text-destructive h-11"
                disabled={undo.isPending}
                onClick={() => undo.mutate(done.id)}
              >
                {undo.isPending ? "Cancelando…" : "Cancelar esta venda"}
              </Button>
            )}
          </>
        ) : (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (ready && !sell.isPending) sell.mutate();
            }}
          >
            <DialogHeader>
              <DialogTitle>Receber</DialogTitle>
              <DialogDescription className="sr-only">Informe o valor recebido para ver o troco</DialogDescription>
            </DialogHeader>
            <div className="flex items-baseline justify-between">
              <span className="text-muted-foreground text-[17px]">Total</span>
              <span className={`text-3xl font-bold ${tabular}`}>{formatBRL(totalCents)}</span>
            </div>
            <label className="grid gap-1.5">
              <span className="font-semibold">Valor recebido</span>
              <Input
                autoFocus
                inputMode="decimal"
                placeholder="Ex.: 50,00"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className={`bg-card h-14 text-2xl font-bold md:text-2xl ${tabular}`}
              />
            </label>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setText(formatBRL(totalCents).replace("R$ ", ""))}
                className="bg-moon text-moon-foreground min-h-11 cursor-pointer rounded-lg font-bold"
              >
                Exato
              </button>
              {NOTES.filter((n) => n >= totalCents)
                .slice(0, 3)
                .map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setText(`${n / 100},00`)}
                    className="border-primary text-primary min-h-11 cursor-pointer rounded-lg border font-semibold"
                  >
                    R$ {n / 100}
                  </button>
                ))}
            </div>
            <div aria-live="polite" className="bg-night text-night-foreground grid min-h-36 content-center justify-items-center gap-2 rounded-2xl p-4">
              <p className="text-night-foreground/80">
                {change === null ? "Valor inválido" : received && change < 0 ? "Falta" : "Troco"}
              </p>
              <p className={`text-moon text-5xl font-bold ${tabular}`}>
                {formatBRL(received && change !== null ? Math.abs(change) : 0)}
              </p>
              {received && change !== null && change > 0 ? <ChangeMoney cents={change} /> : null}
            </div>
            {error ? <p role="alert" className="text-destructive text-sm">{messageOf(error)}</p> : null}
            <Button type="submit" className="h-14 text-[17px] font-bold" disabled={!ready || sell.isPending}>
              {sell.isPending ? "Registrando…" : "Finalizar venda"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
