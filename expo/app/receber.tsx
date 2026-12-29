import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChangeMoney } from "@/components/ChangeMoney";
import { Notice } from "@/components/Notice";
import { closeSheet, Sheet } from "@/components/Sheet";
import { Text } from "@/components/ui/Text";
import { cancelSale, listDishes, registerSale } from "@/lib/api.gen";
import { clearCart, orderOf, useCart } from "@/lib/cart";
import { errorMessage } from "@/lib/errors";
import { success, tick } from "@/lib/haptics";
import { changeFor, formatBRL, pressKey } from "@/lib/money";
import { openReceipt } from "@/lib/receipt";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "back"];
const NOTES = [2000, 5000, 10000, 20000];

export default function PaymentScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const dishes = useLoad("dishes", listDishes);
  const cart = useCart();
  const order = orderOf(dishes.data?.dishes ?? [], cart);
  const [received, setReceived] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: string; change: number; total: number; undone: boolean } | null>(null);

  const change = changeFor(order.totalCents, received);
  const ready = order.count > 0 && change >= 0;

  const finish = async () => {
    setBusy(true);
    setError(null);
    try {
      const { id } = await registerSale({
        items: order.lines.map((l) => ({ dishId: l.dish.id, quantity: l.quantity })),
        receivedCents: received,
      });
      success();
      setDone({ id, change, total: order.totalCents, undone: false });
      clearCart();
    } catch (e) {
      setError(errorMessage(e));
      void dishes.reload();
    } finally {
      setBusy(false);
    }
  };

  const undo = async () => {
    if (!done) return;
    setBusy(true);
    setError(null);
    try {
      await cancelSale({ id: done.id });
      setDone({ ...done, undone: true });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Sheet title={done.undone ? "Venda cancelada" : "Venda registrada"}>
        <View className="flex-1 px-margin" style={{ paddingBottom: insets.bottom + 16 }}>
          <View className="flex-1 justify-center">
            <View className="items-center gap-inset rounded-hero bg-night px-inset py-pause">
              <SymbolView {...symbolProps("moon.fill", { android: "dark_mode" })} size={40} tintColor={colors.moon} />
              <Text className="text-[17px] text-night-foreground">
                {done.undone ? "Devolva o dinheiro ao cliente" : done.change > 0 ? "Entregue de troco" : "Sem troco"}
              </Text>
              <Text className="text-[56px] font-bold leading-[66px] text-moon" style={{ fontVariant: ["tabular-nums"] }}>
                {formatBRL(done.undone ? done.total : done.change)}
              </Text>
              {!done.undone && done.change > 0 ? <ChangeMoney cents={done.change} /> : null}
            </View>
          </View>
          <View className="gap-stack">
            {error ? <Notice message={error} /> : null}
            <Pressable accessibilityRole="button" onPress={closeSheet} className="min-h-[56px] items-center justify-center rounded-control bg-primary active:opacity-80">
              <Text className="text-[17px] font-bold text-primary-foreground">Próxima venda</Text>
            </Pressable>
            {done.undone ? null : (
              <Pressable
                accessibilityRole="button"
                onPress={() => openReceipt(done.id).catch((e) => setError(errorMessage(e)))}
                className="min-h-[48px] items-center justify-center rounded-control border border-primary active:opacity-60"
              >
                <Text className="text-[17px] font-semibold text-primary">Imprimir nota</Text>
              </Pressable>
            )}
            {done.undone ? null : (
              <Pressable accessibilityRole="button" disabled={busy} onPress={undo} className="min-h-[44px] items-center justify-center active:opacity-60">
                <Text className="font-semibold text-destructive">{busy ? "Cancelando…" : "Cancelar esta venda"}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </Sheet>
    );
  }

  return (
    <Sheet title="Receber">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12, gap: 12 }} style={{ flex: 1 }}>
        <View className="flex-row items-baseline justify-between">
          <Text className="text-[17px] text-muted-foreground">Total</Text>
          <Text className="text-[28px] font-bold" style={{ fontVariant: ["tabular-nums"] }}>
            {formatBRL(order.totalCents)}
          </Text>
        </View>
        <View className="flex-row items-baseline justify-between">
          <Text className="text-[17px] text-muted-foreground">Valor recebido</Text>
          <Text className="text-[28px] font-bold text-primary" style={{ fontVariant: ["tabular-nums"] }}>
            {formatBRL(received)}
          </Text>
        </View>
        <View accessibilityLiveRegion="polite" className="min-h-[150px] items-center justify-center gap-stack rounded-card bg-night p-inset">
          <Text className="text-[15px] text-night-foreground/80">{received > 0 && change < 0 ? "Falta" : "Troco"}</Text>
          <Text className="text-[48px] font-bold leading-[56px] text-moon" style={{ fontVariant: ["tabular-nums"] }}>
            {formatBRL(received > 0 ? Math.abs(change) : 0)}
          </Text>
          {received > 0 && change > 0 ? <ChangeMoney cents={change} /> : null}
        </View>
      </ScrollView>
      <View className="gap-stack px-margin" style={{ paddingBottom: insets.bottom + 12 }}>
        {error ? <Notice message={error} /> : null}
        <View className="flex-row gap-stack">
          <Pressable
            accessibilityRole="button"
            onPress={() => setReceived(order.totalCents)}
            className="min-h-[44px] flex-1 items-center justify-center rounded-control bg-moon active:opacity-70"
          >
            <Text className="text-[15px] font-bold text-moon-foreground">Exato</Text>
          </Pressable>
          {NOTES.filter((n) => n >= order.totalCents).slice(0, 3).map((n) => (
            <Pressable
              key={n}
              accessibilityRole="button"
              onPress={() => setReceived(n)}
              className="min-h-[44px] flex-1 items-center justify-center rounded-control border border-primary active:opacity-60"
            >
              <Text className="text-[15px] font-semibold text-primary">R$ {n / 100}</Text>
            </Pressable>
          ))}
        </View>
        <View className="flex-row flex-wrap justify-between gap-y-stack">
          {KEYS.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === "back" ? "Apagar" : key}
              onPress={() => {
                tick();
                setReceived((value) => pressKey(value, key));
              }}
              className="min-h-[52px] w-[32%] items-center justify-center rounded-control bg-card active:bg-secondary"
            >
              {key === "back" ? (
                <SymbolView {...symbolProps("delete.left", { android: "backspace" })} size={24} tintColor={colors.foreground} />
              ) : (
                <Text className="text-[24px] font-semibold" style={{ fontVariant: ["tabular-nums"] }}>
                  {key}
                </Text>
              )}
            </Pressable>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !ready || busy }}
          disabled={!ready || busy}
          onPress={finish}
          className={ready ? "min-h-[56px] items-center justify-center rounded-control bg-primary active:opacity-80" : "min-h-[56px] items-center justify-center rounded-control bg-primary opacity-40"}
        >
          <Text className="text-[17px] font-bold text-primary-foreground">{busy ? "Registrando…" : "Finalizar venda"}</Text>
        </Pressable>
      </View>
    </Sheet>
  );
}
