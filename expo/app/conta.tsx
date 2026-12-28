import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DeleteAccount } from "@/components/DeleteAccount";
import { Notice } from "@/components/Notice";
import { Sheet } from "@/components/Sheet";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { addStaff, listStaff, lockOtherDevices, removeStaff, resetStaffPin } from "@/lib/api.gen";
import { errorMessage } from "@/lib/errors";
import { useMember } from "@/lib/member";
import { useLoad } from "@/lib/use-load";

const ROW = "min-h-[48px] justify-center rounded-control bg-card px-inset active:bg-secondary";

/** The owner adds people by name and hands each one a code, shown here once. */
function Team() {
  const team = useLoad("team", listStaff);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [handed, setHanded] = useState<{ name: string; pin: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (change: () => Promise<{ name: string; pin: string } | null>) => {
    setError(null);
    setBusy(true);
    try {
      setHanded(await change());
      await team.reload();
    } catch (e) {
      setError(errorMessage(e));
    }
    setBusy(false);
    setRemoving(null);
  };

  const add = () => {
    if (!name.trim()) return setError("Escreva o nome do funcionário.");
    void run(async () => {
      const created = await addStaff({ name: name.trim() });
      setName("");
      return created;
    });
  };

  return (
    <View className="gap-stack">
      <Text className="text-[17px] font-bold">Equipe</Text>
      {team.error ? <Notice message={team.error} onRetry={team.reload} /> : null}
      {error ? <Notice message={error} /> : null}
      {handed ? (
        <View accessibilityLiveRegion="polite" className="gap-inline rounded-control bg-moon p-inset">
          <Text className="text-[15px] text-moon-foreground">Código de {handed.name}</Text>
          <Text selectable className="text-[34px] font-bold leading-[41px] tracking-[6px] text-moon-foreground">
            {handed.pin}
          </Text>
          <Text className="text-[15px] text-moon-foreground">
            Anote agora: ele não aparece de novo. Ao entrar, {handed.name} escolhe o próprio código.
          </Text>
        </View>
      ) : null}
      {team.data?.staff.length === 0 ? (
        <Text className="text-[15px] text-muted-foreground">
          Escreva o nome de um funcionário para criar o código dele. Ele vende e anota faltas, sem ver o lucro.
        </Text>
      ) : null}
      {team.data?.staff.map((person) => (
        <View key={person.id} className="gap-inline rounded-control bg-card p-inset">
          <Text className="text-[17px] font-semibold">{person.name}</Text>
          <View className="flex-row items-center gap-item">
            <Text className="flex-1 text-[13px] text-muted-foreground">
              {person.mustChange ? "Ainda não entrou com o código" : "Funcionário"}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={removing === person.id ? `Confirmar remoção de ${person.name}` : `Remover ${person.name}`}
              disabled={busy}
              onPress={() =>
                removing === person.id
                  ? run(async () => {
                      await removeStaff({ id: person.id });
                      return null;
                    })
                  : setRemoving(person.id)
              }
              className="min-h-[44px] justify-center px-stack active:opacity-60"
            >
              <Text className="font-semibold text-destructive">{removing === person.id ? "Confirmar" : "Remover"}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Novo código para ${person.name}`}
              disabled={busy}
              onPress={() => run(() => resetStaffPin({ id: person.id }))}
              className="min-h-[44px] justify-center px-stack active:opacity-60"
            >
              <Text className="font-semibold text-primary">Novo código</Text>
            </Pressable>
          </View>
        </View>
      ))}
      <View className="flex-row items-center gap-stack">
        <Input value={name} onChangeText={setName} placeholder="Nome do funcionário" accessibilityLabel="Nome do funcionário" maxLength={40} returnKeyType="done" onSubmitEditing={add} className="min-w-0 flex-1" />
        <Pressable accessibilityRole="button" disabled={busy} onPress={add} className="min-h-[44px] justify-center rounded-control bg-primary px-inset active:opacity-80">
          <Text className="font-bold text-primary-foreground">Adicionar</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** The owner changes the password, a staff member the code. */
function ChangeSecret({ owner }: { owner: boolean }) {
  const { choose } = useMember();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const what = owner ? "senha" : "código";
  const field = owner
    ? ({ autoCapitalize: "none", autoCorrect: false } as const)
    : ({ keyboardType: "number-pad", maxLength: 4 } as const);

  const submit = async () => {
    if (owner && next.length < 12) return setError("A senha nova precisa ter pelo menos 12 caracteres.");
    if (!owner && !/^\d{4}$/.test(next)) return setError("O código novo precisa ter 4 números.");
    setBusy(true);
    setError(null);
    try {
      await choose(current, next);
      setCurrent("");
      setNext("");
      setOpen(false);
      setDone(true);
    } catch (e) {
      setError(errorMessage(e));
    }
    setBusy(false);
  };

  if (!open) {
    return (
      <Pressable accessibilityRole="button" onPress={() => setOpen(true)} className={ROW}>
        <Text>{done ? `${owner ? "Senha trocada" : "Código trocado"}. Trocar de novo` : `Trocar ${what}`}</Text>
      </Pressable>
    );
  }
  return (
    <View className="gap-stack rounded-card bg-card p-inset">
      <Text className="text-[17px] font-bold">Trocar {what}</Text>
      <Input value={current} onChangeText={setCurrent} placeholder={owner ? "Senha atual" : "Código atual"} accessibilityLabel={owner ? "Senha atual" : "Código atual"} secureTextEntry {...field} />
      <Input value={next} onChangeText={setNext} placeholder={owner ? "Senha nova (12 ou mais caracteres)" : "Código novo (4 números)"} accessibilityLabel={owner ? "Senha nova" : "Código novo"} secureTextEntry {...field} />
      {error ? <Notice message={error} /> : null}
      <Pressable accessibilityRole="button" disabled={busy} onPress={submit} className="min-h-[48px] items-center justify-center rounded-control bg-primary active:opacity-80">
        <Text className="font-bold text-primary-foreground">{busy ? "Aguarde…" : "Salvar"}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setOpen(false)} className="min-h-[44px] items-center justify-center active:opacity-60">
        <Text className="font-semibold text-primary">Cancelar</Text>
      </Pressable>
    </View>
  );
}

/** For a lost phone: every other one needs the owner's password again. */
function LockDevices() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");
  const lock = async () => {
    setState("busy");
    try {
      await lockOtherDevices();
      setState("done");
    } catch {
      setState("failed");
    }
  };
  return (
    <View className="gap-inline">
      <Pressable accessibilityRole="button" disabled={state === "busy"} onPress={lock} className={ROW}>
        <Text>{state === "done" ? "Outros aparelhos bloqueados" : "Bloquear os outros aparelhos"}</Text>
      </Pressable>
      {state === "failed" ? <Notice message="Não foi possível bloquear. Tente de novo." onRetry={lock} /> : null}
      <Text className="px-inset text-[13px] text-muted-foreground">
        Use se um celular for perdido ou roubado. Os outros aparelhos voltam a pedir a senha do dono.
      </Text>
    </View>
  );
}

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const { status, name, leave } = useMember();
  const owner = status === "owner";

  return (
    <Sheet title="Conta">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24, gap: 16 }}>
        <View className="rounded-card bg-card p-inset">
          <Text className="text-[17px] font-semibold">{name}</Text>
          <Text className="text-[15px] text-muted-foreground">{owner ? "Dono" : "Funcionário"}</Text>
        </View>

        {owner ? <Team /> : null}
        <ChangeSecret owner={owner} />
        {owner ? <LockDevices /> : null}

        <Pressable accessibilityRole="button" onPress={() => router.push("/privacidade")} className={ROW}>
          <Text>Política de privacidade</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={leave} className="min-h-[48px] items-center justify-center rounded-control bg-secondary active:opacity-70">
          <Text className="font-semibold">Sair</Text>
        </Pressable>
        {owner ? <DeleteAccount /> : null}
      </ScrollView>
    </Sheet>
  );
}
