import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Notice, Placeholder } from "@/components/Notice";
import { closeSheet, Sheet } from "@/components/Sheet";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getBusiness, saveBusiness, type GetBusinessOutput } from "@/lib/api.gen";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/use-load";

const FIELDS = [
  { key: "name", label: "Nome do restaurante", placeholder: "Luna Refeição", max: 60 },
  { key: "cnpj", label: "CNPJ", placeholder: "00.000.000/0000-00", max: 30 },
  { key: "address", label: "Endereço", placeholder: "Rua, número, bairro e cidade", max: 120 },
  { key: "phone", label: "Telefone", placeholder: "(00) 00000-0000", max: 30 },
  { key: "footer", label: "Mensagem no fim da nota", placeholder: "Obrigado pela preferência!", max: 80 },
] as const;

export default function ReceiptDataScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const business = useLoad("business", getBusiness);
  const [form, setForm] = useState<GetBusinessOutput | null>(business.data ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The saved data arrives after the first frame; typing is never overwritten.
  useEffect(() => {
    if (business.data) setForm((current) => current ?? business.data ?? null);
  }, [business.data]);

  const save = async () => {
    if (!form) return;
    if (!form.name.trim()) return setError("Escreva o nome do restaurante.");
    setBusy(true);
    setError(null);
    try {
      await saveBusiness(form);
      await business.reload();
      toast.show({ message: "Dados da nota salvos" });
      closeSheet();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Sheet title="Dados da nota">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24, gap: 16 }}
      >
        <Text className="text-[15px] text-muted-foreground">É o que sai impresso no alto e no fim de cada nota.</Text>
        {business.error && !form ? <Notice message={business.error} onRetry={business.reload} /> : null}
        {!form && !business.error ? (
          <View className="-mx-margin">
            <Placeholder rows={4} />
          </View>
        ) : null}
        {form
          ? FIELDS.map((field) => (
              <View key={field.key} className="gap-inline">
                <Text className="text-[15px] font-semibold">{field.label}</Text>
                <Input
                  value={form[field.key]}
                  onChangeText={(text) => setForm({ ...form, [field.key]: text })}
                  placeholder={field.placeholder}
                  accessibilityLabel={field.label}
                  maxLength={field.max}
                  keyboardType={field.key === "phone" ? "phone-pad" : "default"}
                  autoCapitalize={field.key === "cnpj" ? "characters" : "sentences"}
                />
              </View>
            ))
          : null}
        {error ? <Notice message={error} /> : null}
        {form ? (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={save}
            className="min-h-[56px] items-center justify-center rounded-control bg-primary active:opacity-80"
          >
            <Text className="text-[17px] font-bold text-primary-foreground">{busy ? "Salvando…" : "Salvar dados"}</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </Sheet>
  );
}
