import { useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Notice, Placeholder } from "@/components/Notice";
import { Sheet } from "@/components/Sheet";
import { Text } from "@/components/ui/Text";
import { cancelSale, listSales } from "@/lib/api.gen";
import { errorMessage } from "@/lib/errors";
import { formatBRL } from "@/lib/money";
import { openReceipt } from "@/lib/receipt";
import { useLoad } from "@/lib/use-load";

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
};

export default function TodaySalesScreen() {
  const insets = useSafeAreaInsets();
  const sales = useLoad("sales-today", () => listSales({ since: startOfToday() }));
  const [asking, setAsking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const list = sales.data?.sales ?? [];
  const total = list.reduce((sum, s) => sum + s.totalCents, 0);

  const cancel = async (id: string) => {
    setError(null);
    try {
      await cancelSale({ id });
      await sales.reload();
    } catch (e) {
      setError(errorMessage(e));
    }
    setAsking(null);
  };

  return (
    <Sheet title="Vendas de hoje">
      <FlatList
        data={list}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24, gap: 8 }}
        ListHeaderComponent={
          <View className="gap-stack pb-item">
            {sales.error ? <Notice message={sales.error} onRetry={sales.reload} /> : null}
            {error ? <Notice message={error} /> : null}
            {list.length > 0 ? (
              <View>
                <Text className="text-[34px] font-bold leading-[41px]" style={{ fontVariant: ["tabular-nums"] }}>
                  {formatBRL(total)}
                </Text>
                <Text className="text-[15px] text-muted-foreground">
                  {list.length === 1 ? "1 venda" : `${list.length} vendas`}
                </Text>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          sales.data ? (
            <Text className="pt-pause text-center text-muted-foreground">As vendas de hoje aparecem aqui.</Text>
          ) : sales.error ? undefined : (
            <View className="-mx-margin">
              <Placeholder />
            </View>
          )
        }
        renderItem={({ item }) => (
          <View className="gap-inline rounded-control bg-card p-inset">
            <View className="flex-row items-baseline gap-item">
              <Text className="flex-1 text-[15px] text-muted-foreground">
                {new Date(item.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
              </Text>
              <Text className="text-[17px] font-bold" style={{ fontVariant: ["tabular-nums"] }}>
                {formatBRL(item.totalCents)}
              </Text>
            </View>
            <Text className="text-[15px]">{item.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</Text>
            <View className="flex-row items-center justify-end gap-group">
              <Pressable
                accessibilityRole="button"
                onPress={() => openReceipt(item.id).catch((e) => setError(errorMessage(e)))}
                className="min-h-[44px] justify-center active:opacity-60"
              >
                <Text className="text-[15px] font-semibold text-primary">Imprimir nota</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => (asking === item.id ? cancel(item.id) : setAsking(item.id))}
                className="min-h-[44px] justify-center active:opacity-60"
              >
                <Text className="text-[15px] font-semibold text-destructive">
                  {asking === item.id ? "Tocar de novo para cancelar" : "Cancelar venda"}
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      />
    </Sheet>
  );
}
