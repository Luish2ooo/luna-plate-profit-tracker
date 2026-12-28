import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Notice } from "@/components/Notice";
import { closeSheet, Sheet } from "@/components/Sheet";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listDishes, saveDish, setDishArchived } from "@/lib/api.gen";
import { errorMessage } from "@/lib/errors";
import { formatBRL, parseBRL, profitOf } from "@/lib/money";
import { useLoad } from "@/lib/use-load";

const asField = (cents: number) => formatBRL(cents).replace("R$ ", "");

export default function DishScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const dishes = useLoad("dishes", listDishes);
  const dish = dishes.data?.dishes.find((d) => d.id === id);
  const [name, setName] = useState(dish?.name ?? "");
  const [price, setPrice] = useState(dish ? asField(dish.priceCents) : "");
  const [cost, setCost] = useState(dish ? asField(dish.costCents ?? 0) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Opened by a reload, the dish arrives after the first frame.
  useEffect(() => {
    if (!dish) return;
    setName((v) => v || dish.name);
    setPrice((v) => v || asField(dish.priceCents));
    setCost((v) => v || asField(dish.costCents ?? 0));
  }, [dish]);

  const priceCents = parseBRL(price);
  const costCents = cost.trim() === "" ? 0 : parseBRL(cost);

  const save = async () => {
    if (!name.trim()) return setError("Escreva o nome do prato.");
    if (!priceCents) return setError("Informe o preço, por exemplo 25,00.");
    if (costCents === null) return setError("Informe o custo, por exemplo 12,50.");
    setBusy(true);
    setError(null);
    try {
      await saveDish({ ...(id ? { id } : {}), name: name.trim(), priceCents, costCents });
      closeSheet();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!id) return;
    setBusy(true);
    try {
      await setDishArchived({ id, archived: true });
      toast.show({
        message: "Prato removido",
        action: {
          label: "Desfazer",
          onPress: () => {
            setDishArchived({ id, archived: false })
              .then(() => dishes.reload())
              .catch((e) => toast.show({ message: errorMessage(e) }));
          },
        },
      });
      closeSheet();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Sheet title={id ? "Editar prato" : "Novo prato"}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24, gap: 16 }}
      >
        <View className="gap-inline">
          <Text className="text-[15px] font-semibold">Nome</Text>
          <Input value={name} onChangeText={setName} placeholder="Ex.: Prato feito de frango" accessibilityLabel="Nome" maxLength={80} autoFocus={!id} />
        </View>
        <View className="flex-row gap-item">
          <View className="flex-1 gap-inline">
            <Text className="text-[15px] font-semibold">Preço de venda</Text>
            <Input value={price} onChangeText={setPrice} placeholder="25,00" keyboardType="decimal-pad" accessibilityLabel="Preço de venda" />
          </View>
          <View className="flex-1 gap-inline">
            <Text className="text-[15px] font-semibold">Custo do prato</Text>
            <Input value={cost} onChangeText={setCost} placeholder="12,00" keyboardType="decimal-pad" accessibilityLabel="Custo do prato" />
          </View>
        </View>
        {priceCents && costCents !== null ? (
          <View className="flex-row items-baseline justify-between rounded-control bg-night px-inset py-item">
            <Text className="text-night-foreground">Lucro por prato</Text>
            <Text className="text-[28px] font-bold text-moon" style={{ fontVariant: ["tabular-nums"] }}>
              {formatBRL(profitOf(priceCents, costCents))}
            </Text>
          </View>
        ) : null}
        {error ? <Notice message={error} /> : null}
        <Pressable accessibilityRole="button" disabled={busy} onPress={save} className="min-h-[56px] items-center justify-center rounded-control bg-primary active:opacity-80">
          <Text className="text-[17px] font-bold text-primary-foreground">{busy ? "Salvando…" : "Salvar prato"}</Text>
        </Pressable>
        {id ? (
          <Pressable accessibilityRole="button" disabled={busy} onPress={remove} className="min-h-[44px] items-center justify-center active:opacity-60">
            <Text className="font-semibold text-destructive">Remover prato</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </Sheet>
  );
}
