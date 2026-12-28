import { Redirect, router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { Dock } from "@/components/Dock";
import { Notice, Placeholder } from "@/components/Notice";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Text } from "@/components/ui/Text";
import { useToastClearance } from "@/components/ui/Toast";
import { listDishes } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useMember } from "@/lib/member";
import { formatBRL, profitOf } from "@/lib/money";
import { useLoad } from "@/lib/use-load";

export default function DishesScreen() {
  const owner = useMember().status === "owner";
  const dishes = useLoad("dishes", listDishes);
  // Keeps the Undo toast above the "Novo prato" button and the tab bar.
  useToastClearance(140);
  if (!owner) return <Redirect href="/" />;
  return (
    <View className="flex-1 bg-background">
      <ScreenHeader title="Pratos" />
      <FlatList
        data={dishes.data?.dishes ?? []}
        keyExtractor={(d) => d.id}
        style={{ flex: 1 }}
        contentContainerStyle={[readable, { paddingHorizontal: 20, paddingBottom: 16, gap: 8 }]}
        ListHeaderComponent={dishes.error ? <Notice message={dishes.error} onRetry={dishes.reload} /> : undefined}
        ListEmptyComponent={
          dishes.data ? (
            <Text className="pt-pause text-center text-muted-foreground">
              Cada prato que você cadastrar aparece aqui e no caixa.
            </Text>
          ) : dishes.error ? undefined : (
            <View className="-mx-margin">
              <Placeholder />
            </View>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Editar prato"
            onPress={() => router.push({ pathname: "/prato", params: { id: item.id } })}
            className="min-h-[68px] flex-row items-center gap-item rounded-control bg-card px-inset py-item active:bg-secondary"
          >
            <View className="flex-1">
              <Text className="text-[17px] font-semibold">{item.name}</Text>
              <Text className="text-[13px] text-muted-foreground">Custo {formatBRL(item.costCents ?? 0)}</Text>
            </View>
            <View className="items-end">
              <Text className="text-[17px] font-bold" style={{ fontVariant: ["tabular-nums"] }}>
                {formatBRL(item.priceCents)}
              </Text>
              <Text className="text-[13px] font-semibold text-primary">
                Lucro {formatBRL(profitOf(item.priceCents, item.costCents ?? 0))}
              </Text>
            </View>
          </Pressable>
        )}
      />
      <Dock>
        <View className="px-margin pb-item pt-stack">
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/prato")}
            className="min-h-[56px] items-center justify-center rounded-control bg-primary active:opacity-80"
          >
            <Text className="text-[17px] font-bold text-primary-foreground">Novo prato</Text>
          </Pressable>
        </View>
      </Dock>
    </View>
  );
}
