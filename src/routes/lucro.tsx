import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBRL, summarize } from "@/lib/money";
import { fetchReport } from "@/lib/store.functions";

export const Route = createFileRoute("/lucro")({
  head: () => ({
    meta: [
      { title: "Lucro · Luna Refeição" },
      { name: "description", content: "Acompanhe o lucro e o progresso do Luna Refeição." },
      { property: "og:title", content: "Lucro · Luna Refeição" },
      { property: "og:description", content: "Acompanhe o lucro e o progresso do Luna Refeição." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Profit,
});

const PERIODS = [
  { label: "Hoje", days: 1, before: "ontem" },
  { label: "7 dias", days: 7, before: "os 7 dias antes" },
  { label: "30 dias", days: 30, before: "os 30 dias antes" },
] as const;

function timeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo";
  } catch {
    return "America/Sao_Paulo";
  }
}

function Profit() {
  const loadReport = useServerFn(fetchReport);
  const [days, setDays] = useState<1 | 7 | 30>(7);
  // Days are counted on this device's clock, so the report is read in the browser.
  const report = useQuery({
    queryKey: ["report", days],
    queryFn: () => loadReport({ data: { timeZone: timeZone(), periodDays: days } }),
  });

  const summary = report.data ? summarize(report.data.days, days, new Date()) : null;
  const before = PERIODS.find((p) => p.days === days)?.before;
  const difference = summary ? summary.current.profitCents - summary.previous.profitCents : 0;
  const peak = Math.max(1, ...(summary?.series.map((d) => d.profitCents) ?? []));

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="text-2xl font-bold">Lucro</h1>
      <div role="group" aria-label="Período" className="bg-secondary mt-4 grid grid-cols-3 gap-1 rounded-xl p-1">
        {PERIODS.map((p) => (
          <button
            key={p.days}
            type="button"
            aria-pressed={p.days === days}
            onClick={() => setDays(p.days)}
            className={`min-h-11 cursor-pointer rounded-lg font-semibold ${p.days === days ? "bg-card shadow-xs" : "text-muted-foreground"}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {report.isError ? (
        <div role="alert" className="mt-4">
          <p className="text-destructive">Não foi possível carregar o lucro.</p>
          <Button variant="outline" className="mt-2 h-11" onClick={() => void report.refetch()}>
            Tentar de novo
          </Button>
        </div>
      ) : null}
      {report.isPending ? (
        <div className="mt-4 grid gap-4">
          <Skeleton className="h-16 w-56" />
          <Skeleton className="h-40" />
          <Skeleton className="h-36" />
        </div>
      ) : null}

      {summary && report.data ? (
        <div className="mt-4 grid gap-4">
          <div>
            <p className="text-5xl font-bold tabular-nums">{formatBRL(summary.current.profitCents)}</p>
            <p className="text-muted-foreground">
              {difference === 0
                ? `Igual a ${before}`
                : `${formatBRL(Math.abs(difference))} ${difference > 0 ? "a mais" : "a menos"} que ${before}`}
            </p>
          </div>

          <div className="bg-night text-night-foreground rounded-2xl p-4">
            <div
              role="img"
              aria-label={`Lucro por dia: ${summary.series.map((d) => `dia ${d.date.getDate()}, ${formatBRL(d.profitCents)}`).join("; ")}`}
              className="flex h-[120px] items-end"
              style={{ gap: summary.series.length > 7 ? 2 : 8 }}
            >
              {summary.series.map((d, i) => (
                <div
                  key={d.date.toISOString()}
                  title={`${d.date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}: ${formatBRL(d.profitCents)}`}
                  className={`flex-1 rounded-t-sm ${i === summary.series.length - 1 ? "bg-moon" : "bg-moon/50"}`}
                  style={{ height: Math.max(3, (Math.max(0, d.profitCents) / peak) * 120) }}
                />
              ))}
            </div>
            <div className="text-night-foreground/80 flex justify-between pt-2 text-sm">
              <span>{summary.series[0]?.date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}</span>
              <span>Hoje</span>
            </div>
          </div>

          <dl className="bg-card divide-y rounded-2xl px-4">
            {[
              ["Vendido", formatBRL(summary.current.revenueCents)],
              ["Custo dos pratos", formatBRL(summary.current.costCents)],
              ["Número de vendas", String(summary.current.salesCount)],
            ].map(([label, value]) => (
              <div key={label} className="flex min-h-12 items-center justify-between gap-3">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-muted-foreground text-sm">
            Lucro é o valor vendido menos o custo dos pratos. Contas como aluguel, luz e salários não entram.
          </p>

          {report.data.topDishes.length > 0 ? (
            <section className="pt-2">
              <h2 className="text-[17px] font-bold">Mais vendidos</h2>
              <ul className="mt-2">
                {report.data.topDishes.map((d) => (
                  <li key={d.name} className="grid min-h-11 grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-3">
                    <span className="text-primary text-[17px] font-bold tabular-nums">{d.quantity}×</span>
                    <span className="truncate">{d.name}</span>
                    <span className="text-muted-foreground tabular-nums">{formatBRL(d.revenueCents)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </main>
  );
}
