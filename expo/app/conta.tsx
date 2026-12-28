import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DeleteAccount } from "@/components/DeleteAccount";
import { Notice } from "@/components/Notice";
import { Sheet } from "@/components/Sheet";
import { Text } from "@/components/ui/Text";
import { listTeam, removeMember, setMemberRole } from "@/lib/api.gen";
import { errorMessage } from "@/lib/errors";
import { useMember } from "@/lib/member";
import { useLoad } from "@/lib/use-load";

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const { status, email, userId, leave } = useMember();
  const owner = status === "owner";
  const team = useLoad(owner ? "team" : "team-self", listTeam);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const others = team.data?.members.filter((m) => m.userId !== userId) ?? [];

  const run = async (change: () => Promise<unknown>) => {
    setError(null);
    try {
      await change();
      await team.reload();
    } catch (e) {
      setError(errorMessage(e));
    }
    setRemoving(null);
  };

  return (
    <Sheet title="Conta">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24, gap: 16 }}>
        <View className="rounded-card bg-card p-inset">
          <Text className="text-[17px] font-semibold">{email}</Text>
          <Text className="text-[15px] text-muted-foreground">{owner ? "Dono" : "Funcionário"}</Text>
        </View>

        {owner ? (
          <View className="gap-stack">
            <Text className="text-[17px] font-bold">Equipe</Text>
            {team.error ? <Notice message={team.error} onRetry={team.reload} /> : null}
            {error ? <Notice message={error} /> : null}
            {team.data && others.length === 0 ? (
              <Text className="text-[15px] text-muted-foreground">
                Peça ao funcionário para criar uma conta no app. Ele aparece aqui para você aprovar.
              </Text>
            ) : null}
            {others.map((m) => (
              <View key={m.userId} className="gap-stack rounded-control bg-card p-inset">
                <Text className="text-[15px] font-semibold">{m.email}</Text>
                <View className="flex-row items-center gap-item">
                  <Text className="flex-1 text-[13px] text-muted-foreground">
                    {m.role === "pending" ? "Esperando aprovação" : "Funcionário"}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => (removing === m.userId ? run(() => removeMember({ userId: m.userId })) : setRemoving(m.userId))}
                    className="min-h-[44px] justify-center px-stack active:opacity-60"
                  >
                    <Text className="font-semibold text-destructive">{removing === m.userId ? "Confirmar" : "Remover"}</Text>
                  </Pressable>
                  {m.role === "pending" ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => run(() => setMemberRole({ userId: m.userId, role: "staff" }))}
                      className="min-h-[44px] justify-center rounded-control bg-primary px-inset active:opacity-80"
                    >
                      <Text className="font-bold text-primary-foreground">Aprovar</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        ) : null}

        <Pressable accessibilityRole="button" onPress={() => router.push("/privacidade")} className="min-h-[48px] justify-center rounded-control bg-card px-inset active:bg-secondary">
          <Text>Política de privacidade</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={leave} className="min-h-[48px] items-center justify-center rounded-control bg-secondary active:opacity-70">
          <Text className="font-semibold">Sair da conta</Text>
        </Pressable>
        <DeleteAccount />
      </ScrollView>
    </Sheet>
  );
}
