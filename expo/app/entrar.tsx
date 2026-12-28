import { Image } from "expo-image";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Notice } from "@/components/Notice";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { errorMessage } from "@/lib/errors";
import { readable } from "@/lib/layout";
import { useMember } from "@/lib/member";

const PRIMARY = "min-h-[52px] items-center justify-center rounded-control bg-primary active:opacity-80";
const LINK = "min-h-[44px] items-center justify-center active:opacity-60";
const CODE = "min-h-[56px] text-center text-[28px] font-bold tracking-[8px]";

function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
}

/** The owner's password opens the app on this phone. */
function OwnerEntry({ firstTime }: { firstTime: boolean }) {
  const member = useMember();
  const { busy, error, setError, run } = useSubmit();
  const [password, setPassword] = useState("");
  const submit = () => {
    if (!password) return setError("Escreva a senha do dono.");
    void run(() => member.unlock(password));
  };
  return (
    <View className="gap-item">
      <Text className="text-center text-[22px] font-bold">Senha do dono</Text>
      {firstTime ? (
        <Text className="text-center text-[15px] text-muted-foreground">
          Só o dono abre o app num aparelho novo. Depois, cada funcionário entra com o próprio código.
        </Text>
      ) : null}
      <Input value={password} onChangeText={setPassword} placeholder="Senha" accessibilityLabel="Senha do dono" secureTextEntry autoCapitalize="none" autoCorrect={false} textContentType="password" autoComplete="current-password" returnKeyType="go" onSubmitEditing={submit} />
      {error ? <Notice message={error} /> : null}
      <Pressable accessibilityRole="button" disabled={busy} onPress={submit} className={PRIMARY}>
        <Text className="text-[17px] font-bold text-primary-foreground">{busy ? "Aguarde…" : "Entrar"}</Text>
      </Pressable>
    </View>
  );
}

/** On a phone the owner opened: pick your name, type your code. */
function StaffEntry() {
  const member = useMember();
  const { listNames } = member;
  const [names, setNames] = useState<{ data?: { id: string; name: string }[]; error: string | null }>({ error: null });
  const reload = useCallback(async () => {
    try {
      setNames({ data: await listNames(), error: null });
    } catch (e) {
      setNames({ error: errorMessage(e) });
    }
    // The list is read once per visit to this screen; listNames changes identity on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  const { busy, error, setError, run } = useSubmit();
  const [asOwner, setAsOwner] = useState(false);
  const [picked, setPicked] = useState<{ id: string; name: string } | null>(null);
  const [pin, setPin] = useState("");

  const type = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 4);
    setPin(digits);
    setError(null);
    if (digits.length === 4 && picked && !busy) {
      void run(async () => {
        try {
          await member.enter(picked.id, digits);
        } catch (e) {
          setPin("");
          throw e;
        }
      });
    }
  };

  if (asOwner || names.data?.length === 0) {
    return (
      <View className="gap-item">
        <OwnerEntry firstTime={false} />
        {names.data?.length ? (
          <Pressable accessibilityRole="button" onPress={() => setAsOwner(false)} className={LINK}>
            <Text className="font-semibold text-primary">Sou funcionário</Text>
          </Pressable>
        ) : (
          <Text className="text-center text-[15px] text-muted-foreground">
            Para um funcionário entrar, o dono cadastra o nome dele na tela Conta.
          </Text>
        )}
      </View>
    );
  }

  return (
    <View className="gap-item">
      <Text className="text-center text-[22px] font-bold">{picked ? `Código de ${picked.name}` : "Quem é você?"}</Text>
      {names.error ? <Notice message={names.error} onRetry={reload} /> : null}
      {!names.data && !names.error ? <View className="h-[120px] rounded-card bg-muted" accessibilityLabel="Carregando" /> : null}
      {picked ? (
        <>
          <Input value={pin} onChangeText={type} placeholder="••••" accessibilityLabel="Código" keyboardType="number-pad" secureTextEntry maxLength={4} autoFocus editable={!busy} className={CODE} />
          {error ? <Notice message={error} /> : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setPicked(null);
              setPin("");
              setError(null);
            }}
            className={LINK}
          >
            <Text className="font-semibold text-primary">Trocar de pessoa</Text>
          </Pressable>
        </>
      ) : (
        <>
          {names.data?.map((person) => (
            <Pressable key={person.id} accessibilityRole="button" onPress={() => setPicked(person)} className="min-h-[52px] justify-center rounded-control bg-card px-inset active:bg-secondary">
              <Text className="text-[17px] font-semibold">{person.name}</Text>
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" onPress={() => setAsOwner(true)} className={LINK}>
            <Text className="font-semibold text-primary">Entrar como dono</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

/** A code handed out by the owner is used once: the person chooses their own before anything else. */
function ChooseCode() {
  const member = useMember();
  const { busy, error, setError, run } = useSubmit();
  const [current, setCurrent] = useState(member.typedCode ?? "");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const digits = (set: (value: string) => void) => (text: string) => set(text.replace(/\D/g, "").slice(0, 4));

  const submit = () => {
    if (current.length !== 4) return setError("Escreva o código que o dono te passou.");
    if (next.length !== 4) return setError("O código novo precisa ter 4 números.");
    if (next !== again) return setError("Os dois códigos novos não são iguais.");
    void run(() => member.choose(current, next));
  };

  return (
    <View className="gap-item">
      <Text className="text-center text-[22px] font-bold">Escolha seu código</Text>
      <Text className="text-center text-[15px] text-muted-foreground">
        {member.name}, crie um código de 4 números que só você saiba. É com ele que você entra daqui em diante.
      </Text>
      {member.typedCode ? null : (
        <Input value={current} onChangeText={digits(setCurrent)} placeholder="Código que o dono passou" accessibilityLabel="Código que o dono passou" keyboardType="number-pad" secureTextEntry maxLength={4} />
      )}
      <Input value={next} onChangeText={digits(setNext)} placeholder="Código novo" accessibilityLabel="Código novo" keyboardType="number-pad" secureTextEntry maxLength={4} />
      <Input value={again} onChangeText={digits(setAgain)} placeholder="Repita o código novo" accessibilityLabel="Repita o código novo" keyboardType="number-pad" secureTextEntry maxLength={4} returnKeyType="go" onSubmitEditing={submit} />
      {error ? <Notice message={error} /> : null}
      <Pressable accessibilityRole="button" disabled={busy} onPress={submit} className={PRIMARY}>
        <Text className="text-[17px] font-bold text-primary-foreground">{busy ? "Aguarde…" : "Salvar código"}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={member.leave} className={LINK}>
        <Text className="font-semibold text-primary">Sair</Text>
      </Pressable>
    </View>
  );
}

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const member = useMember();

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, { flexGrow: 1, justifyContent: "center", padding: 24, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, gap: 16 }]}
      >
        <View className="items-center gap-item pb-item">
          <Image source={require("../assets/icon.png")} style={{ width: 112, height: 112, borderRadius: 28 }} contentFit="cover" />
          <Text accessibilityRole="header" className="text-[34px] font-bold leading-[41px] text-primary">
            Luna Refeição
          </Text>
        </View>

        {member.status === "locked" ? (
          <OwnerEntry firstTime />
        ) : member.status === "signedOut" ? (
          <StaffEntry />
        ) : member.status === "mustChange" ? (
          <ChooseCode />
        ) : member.status === "error" ? (
          <View className="gap-item">
            <Text className="text-center text-[22px] font-bold">Não foi possível abrir</Text>
            <Text className="text-center text-muted-foreground">{member.error}</Text>
            <Pressable accessibilityRole="button" onPress={member.refresh} className={PRIMARY}>
              <Text className="font-bold text-primary-foreground">Tentar de novo</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={member.leave} className={LINK}>
              <Text className="font-semibold text-primary">Sair</Text>
            </Pressable>
          </View>
        ) : (
          <View className="h-[160px] rounded-card bg-muted" accessibilityLabel="Carregando" />
        )}

        <Pressable accessibilityRole="button" onPress={() => router.push("/privacidade")} className={LINK}>
          <Text className="text-[13px] text-muted-foreground">Política de privacidade</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
