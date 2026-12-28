import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, Pressable, View } from "react-native";

import { Dock } from "@/components/Dock";
import { Notice, Placeholder } from "@/components/Notice";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Text } from "@/components/ui/Text";
import { listDishes, listTeam } from "@/lib/api.gen";
import { changeQuantity, clearCart, orderOf, useCart } from "@/lib/cart";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { useMember } from "@/lib/member";
import { formatBRL } from "@/lib/money";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function RegisterScreen() {
  const colors = useThemeColors();
  const owner = useMember().status === "owner";
  const dishes = useLoad("dishes", listDishes);
  const team = useLoad(owner ? "team" : "team-self", listTeam);
  const cart = useCart();
  const list = dishes.data?.dishes ?? [];
  const order = orderOf(list, cart);
  const waiting = owner ? (team.data?.members.filter((m) => m.role === "pending").length ?? 0) : 0;

  const add = (id: string, delta: number) => {
    tick();
    changeQuantity(id, delta);
  };

  return (
    <View className="flex-1 bg-background">
      <ScreenHeader
        title="Caixa"
        kicker="Luna Refeição"
        actions={[
          { icon: "list.bullet", label: "Vendas de hoje", onPress: () => router.push("/vendas") },
          { icon: "person.circle", label: "Conta e equipe", onPress: () => router.push("/conta"), badge: waiting > 0 },
        ]}
      />
      <FlatList
        data={list}
        keyExtractor={(d) => d.id}
        style={{ flex: 1 }}
        contentContainerStyle={[readable, { paddingHorizontal: 20, paddingBottom: 16, gap: 8 }]}
        ListHeaderComponent={
          <View className="gap-stack">
            {dishes.error ? <Notice message={dishes.error} onRetry={dishes.reload} /> : null}
            {waiting > 0 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/conta")}
                className="min-h-[48px] flex-row items-center gap-item rounded-control bg-moon px-inset active:opacity-80"
              >
                <Text className="flex-1 text-[15px] font-semibold text-moon-foreground">
                  {waiting === 1 ? "1 pessoa esperando sua aprovação" : `${waiting} pessoas esperando sua aprovação`}
                </Text>
                <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={colors.moonForeground} />
              </Pressable>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          dishes.data ? (
            <View className="items-center gap-item pt-pause">
              <Text className="text-center text-muted-foreground">
                {owner ? "Cadastre seus pratos e preços para começar a vender." : "O dono ainda não cadastrou os pratos."}
              </Text>
              {owner ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push("/prato")}
                  className="min-h-[48px] justify-center rounded-control bg-primary px-group active:opacity-80"
                >
                  <Text className="font-semibold text-primary-foreground">Cadastrar primeiro prato</Text>
                </Pressable>
              ) : null}
            </View>
          ) : dishes.error ? undefined : (
            <View className="-mx-margin">
              <Placeholder rows={4} />
            </View>
          )
        }
        renderItem={({ item }) => {
          const quantity = cart[item.id] ?? 0;
          return (
            <View className={quantity ? "flex-row items-center rounded-control border-2 border-primary bg-card" : "flex-row items-center rounded-control border-2 border-card bg-card"}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Adicionar ${item.name}, ${formatBRL(item.priceCents)}`}
                onPress={() => add(item.id, 1)}
                className="min-h-[68px] flex-1 justify-center px-inset py-stack active:opacity-60"
              >
                <Text className="text-[17px] font-semibold">{item.name}</Text>
                <Text className="text-[15px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                  {formatBRL(item.priceCents)}
                </Text>
              </Pressable>
              <View className="flex-row items-center gap-inline pr-stack">
                {quantity > 0 ? (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Tirar um ${item.name}`}
                      onPress={() => add(item.id, -1)}
                      className="h-[44px] w-[44px] items-center justify-center rounded-[22px] bg-secondary active:opacity-60"
                    >
                      <SymbolView {...symbolProps("minus")} size={20} tintColor={colors.foreground} />
                    </Pressable>
                    <Text className="min-w-[30px] text-center text-[20px] font-bold" style={{ fontVariant: ["tabular-nums"] }}>
                      {quantity}
                    </Text>
                  </>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Mais um ${item.name}`}
                  onPress={() => add(item.id, 1)}
                  className="h-[44px] w-[44px] items-center justify-center rounded-[22px] bg-primary active:opacity-70"
                >
                  <SymbolView {...symbolProps("plus")} size={20} tintColor={colors.primaryForeground} />
                </Pressable>
              </View>
            </View>
          );
        }}
      />
      {list.length > 0 ? (
        <Dock>
          <View className="mx-item mb-item flex-row items-center gap-item rounded-card bg-night p-item pl-inset">
            <View className="flex-1">
              <View className="flex-row items-center gap-item">
                <Text className="text-[13px] text-night-foreground/80">
                  {order.count === 0 ? "Toque nos pratos" : order.count === 1 ? "1 item" : `${order.count} itens`}
                </Text>
                {order.count > 0 ? (
                  <Pressable accessibilityRole="button" onPress={clearCart} hitSlop={12} className="active:opacity-60">
                    <Text className="text-[13px] font-semibold text-moon">Limpar</Text>
                  </Pressable>
                ) : null}
              </View>
              <Text className="text-[34px] font-bold leading-[41px] text-night-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                {formatBRL(order.totalCents)}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: order.count === 0 }}
              disabled={order.count === 0}
              onPress={() => router.push("/receber")}
              className={order.count === 0 ? "min-h-[56px] justify-center rounded-control bg-moon px-group opacity-40" : "min-h-[56px] justify-center rounded-control bg-moon px-group active:opacity-80"}
            >
              <Text className="text-[17px] font-bold text-moon-foreground">Receber</Text>
            </Pressable>
          </View>
        </Dock>
      ) : null}
    </View>
  );
}
