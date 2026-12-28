import { Redirect } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { SegmentedControl } from "@/components/native";
import { Notice, Placeholder } from "@/components/Notice";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Text } from "@/components/ui/Text";
import { getReport } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useMember } from "@/lib/member";
import { formatBRL, summarize } from "@/lib/money";
import { useLoad } from "@/lib/use-load";

const PERIODS = [
  { label: "Hoje", value: "1", before: "ontem" },
  { label: "7 dias", value: "7", before: "os 7 dias antes" },
  { label: "30 dias", value: "30", before: "os 30 dias antes" },
] as const;

function timeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo";
  } catch {
    return "America/Sao_Paulo";
  }
}

export default function ProfitScreen() {
  const owner = useMember().status === "owner";
  const clearance = useTabBarClearance();
  const [period, setPeriod] = useState<"1" | "7" | "30">("7");
  const days = Number(period);
  const report = useLoad(`report-${period}`, () => getReport({ timeZone: timeZone(), periodDays: days }));
  if (!owner) return <Redirect href="/" />;

  const summary = report.data ? summarize(report.data.days, days, new Date()) : null;
  const before = PERIODS.find((p) => p.value === period)?.before;
  const difference = summary ? summary.current.profitCents - summary.previous.profitCents : 0;
  const peak = Math.max(1, ...(summary?.series.map((d) => d.profitCents) ?? []));

  return (
    <View className="flex-1 bg-background">
      <ScreenHeader title="Lucro" />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { paddingHorizontal: 20, paddingBottom: clearance + 24, gap: 16 }]}>
        <SegmentedControl options={[...PERIODS]} value={period} onChange={setPeriod} />
        {report.error ? <Notice message={report.error} onRetry={report.reload} /> : null}
        {!summary ? (
          report.error ? null : (
            <View className="-mx-margin">
              <Placeholder />
            </View>
          )
        ) : (
          <>
            <View>
              <Text className="text-[44px] font-bold leading-[54px]" style={{ fontVariant: ["tabular-nums"] }}>
                {formatBRL(summary.current.profitCents)}
              </Text>
              <Text className="text-[15px] text-muted-foreground">
                {difference === 0
                  ? `Igual a ${before}`
                  : `${formatBRL(Math.abs(difference))} ${difference > 0 ? "a mais" : "a menos"} que ${before}`}
              </Text>
            </View>

            <View className="rounded-card bg-night p-inset">
              <View
                accessible
                accessibilityLabel={`Lucro por dia: ${summary.series.map((d) => `dia ${d.date.getDate()}, ${formatBRL(d.profitCents)}`).join("; ")}`}
                className="h-[120px] flex-row items-end"
                style={{ gap: summary.series.length > 7 ? 2 : 8 }}
              >
                {summary.series.map((d, i) => (
                  <View
                    key={d.date.toISOString()}
                    className={i === summary.series.length - 1 ? "flex-1 rounded-t-[4px] bg-moon" : "flex-1 rounded-t-[4px] bg-moon/50"}
                    style={{ height: Math.max(3, (Math.max(0, d.profitCents) / peak) * 120) }}
                  />
                ))}
              </View>
              <View className="flex-row justify-between pt-stack">
                <Text className="text-[13px] text-night-foreground/80">
                  {summary.series[0]?.date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
                </Text>
                <Text className="text-[13px] text-night-foreground/80">Hoje</Text>
              </View>
            </View>

            <View className="rounded-card bg-card px-inset">
              {[
                ["Vendido", formatBRL(summary.current.revenueCents)],
                ["Custo dos pratos", formatBRL(summary.current.costCents)],
                ["Número de vendas", String(summary.current.salesCount)],
              ].map(([label, value], i) => (
                <View key={label} className={i ? "min-h-[48px] flex-row items-center border-t-hairline border-border" : "min-h-[48px] flex-row items-center"}>
                  <Text className="flex-1 text-muted-foreground">{label}</Text>
                  <Text className="font-bold" style={{ fontVariant: ["tabular-nums"] }}>{value}</Text>
                </View>
              ))}
            </View>
            <Text className="text-[13px] text-muted-foreground">
              Lucro é o valor vendido menos o custo dos pratos. Contas como aluguel, luz e salários não entram.
            </Text>

            {report.data && report.data.topDishes.length > 0 ? (
              <View className="gap-stack pt-item">
                <Text className="text-[17px] font-bold">Mais vendidos</Text>
                {report.data.topDishes.map((d) => (
                  <View key={d.name} className="min-h-[44px] flex-row items-center gap-item">
                    <Text className="min-w-[44px] text-[17px] font-bold text-primary" style={{ fontVariant: ["tabular-nums"] }}>
                      {d.quantity}×
                    </Text>
                    <Text className="flex-1">{d.name}</Text>
                    <Text className="text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{formatBRL(d.revenueCents)}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}
