import { SymbolView } from "expo-symbols";
import { useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, type TextInputInstance, View } from "react-native";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Notice, Placeholder } from "@/components/Notice";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast, useToastClearance } from "@/components/ui/Toast";
import { addMissing, listMissing, removeMissing, setMissingResolved } from "@/lib/api.gen";
import { errorMessage } from "@/lib/errors";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function StockScreen() {
  const colors = useThemeColors();
  const toast = useToast();
  const clearance = useTabBarClearance();
  // Keeps the Undo toast above the tab bar.
  useToastClearance(56);
  const stock = useLoad("missing", listMissing);
  const [name, setName] = useState("");
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<TextInputInstance>(null);

  const items = stock.data?.items ?? [];
  const open = items.filter((i) => !i.resolved).length;

  // Every change is one call and a fresh list.
  const run = async (change: () => Promise<unknown>) => {
    setError(null);
    try {
      await change();
      await stock.reload();
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    }
  };

  const add = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    if (await run(() => addMissing({ name: name.trim(), detail: detail.trim() }))) {
      setName("");
      setDetail("");
      tick();
    }
    setBusy(false);
  };

  const toggle = async (id: string, resolved: boolean) => {
    tick();
    if (!(await run(() => setMissingResolved({ id, resolved })))) return;
    if (resolved) {
      toast.show({
        message: "Marcado como comprado",
        action: { label: "Desfazer", onPress: () => void run(() => setMissingResolved({ id, resolved: false })) },
      });
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background">
        <ScreenHeader title="Estoque" />
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={[readable, { paddingHorizontal: 20, paddingBottom: clearance + 24, gap: 8 }]}
          ListHeaderComponent={
            <View className="gap-stack pb-item">
              <Input ref={nameRef} value={name} onChangeText={setName} placeholder="O que está faltando?" accessibilityLabel="O que está faltando" maxLength={80} returnKeyType="done" onSubmitEditing={add} />
              <View className="flex-row gap-stack">
                <View className="min-w-0 flex-1">
                  <Input className="min-w-0" value={detail} onChangeText={setDetail} placeholder="Quanto? Ex.: 5 kg" accessibilityLabel="Quantidade" maxLength={80} returnKeyType="done" onSubmitEditing={add} />
                </View>
                <Pressable
                  accessibilityRole="button"
                  disabled={!name.trim() || busy}
                  onPress={add}
                  className={name.trim() ? "min-h-[48px] justify-center rounded-control bg-primary px-group active:opacity-80" : "min-h-[48px] justify-center rounded-control bg-primary px-group opacity-40"}
                >
                  <Text className="font-bold text-primary-foreground">Anotar</Text>
                </Pressable>
              </View>
              {stock.error ? <Notice message={stock.error} onRetry={stock.reload} /> : null}
              {error ? <Notice message={error} /> : null}
              {stock.data ? (
                <Text className="pt-item text-[17px] font-bold">
                  {open === 0 ? "Nada faltando" : open === 1 ? "1 item para comprar" : `${open} itens para comprar`}
                </Text>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            stock.data || stock.error ? undefined : (
              <View className="-mx-margin">
                <Placeholder />
              </View>
            )
          }
          renderItem={({ item }) => (
            <View className={item.resolved ? "flex-row items-center rounded-control" : "flex-row items-center rounded-control bg-card"}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.resolved }}
                accessibilityLabel={item.resolved ? `Voltar ${item.name} para a lista` : `Marcar ${item.name} como comprado`}
                onPress={() => toggle(item.id, !item.resolved)}
                className="min-h-[60px] flex-1 flex-row items-center gap-item px-item py-stack active:opacity-60"
              >
                <SymbolView
                  {...symbolProps(item.resolved ? "checkmark.circle.fill" : "circle", { android: item.resolved ? "check_circle" : "radio_button_unchecked" })}
                  size={28}
                  tintColor={item.resolved ? colors.mutedForeground : colors.primary}
                />
                <View className="flex-1">
                  <Text className={item.resolved ? "text-[17px] text-muted-foreground line-through" : "text-[17px] font-semibold"}>{item.name}</Text>
                  {item.detail ? <Text className="text-[15px] text-muted-foreground">{item.detail}</Text> : null}
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Apagar ${item.name}`}
                onPress={async () => {
                  if (!(await run(() => removeMissing({ id: item.id })))) return;
                  toast.show({
                    message: "Item apagado",
                    action: { label: "Desfazer", onPress: () => void run(() => addMissing({ name: item.name, detail: item.detail })) },
                  });
                }}
                className="h-[48px] w-[48px] items-center justify-center active:opacity-60"
              >
                <SymbolView {...symbolProps("trash")} size={20} tintColor={colors.mutedForeground} />
              </Pressable>
            </View>
          )}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
