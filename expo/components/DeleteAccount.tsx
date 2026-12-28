import { useState } from "react";
import { Pressable, View } from "react-native";

import { Notice } from "@/components/Notice";
import { Text } from "@/components/ui/Text";
import { errorMessage } from "@/lib/errors";
import { useMember } from "@/lib/member";

export function DeleteAccount() {
  const { status, removeAccount } = useMember();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    try {
      await removeAccount();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  if (!asking) {
    return (
      <Pressable accessibilityRole="button" onPress={() => setAsking(true)} className="min-h-[44px] items-center justify-center active:opacity-60">
        <Text className="text-[15px] text-destructive">Excluir minha conta</Text>
      </Pressable>
    );
  }
  return (
    <View className="gap-stack rounded-card bg-card p-inset">
      <Text className="text-[15px]">
        {status === "owner"
          ? "Isso apaga os pratos, as vendas, o lucro, o estoque e o acesso de toda a equipe. Não dá para desfazer."
          : "Sua conta será apagada. Não dá para desfazer."}
      </Text>
      {error ? <Notice message={error} /> : null}
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={confirm}
        className="min-h-[48px] items-center justify-center rounded-control bg-destructive active:opacity-80"
      >
        <Text className="font-semibold text-destructive-foreground">{busy ? "Excluindo…" : "Sim, excluir conta"}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setAsking(false)} className="min-h-[44px] items-center justify-center active:opacity-60">
        <Text className="font-semibold text-primary">Cancelar</Text>
      </Pressable>
    </View>
  );
}
