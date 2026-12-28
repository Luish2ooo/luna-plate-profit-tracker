import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DeleteAccount } from "@/components/DeleteAccount";
import { Notice } from "@/components/Notice";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { errorMessage } from "@/lib/errors";
import { readable } from "@/lib/layout";
import { useMember } from "@/lib/member";
import { signIn, signUp } from "@/lib/supabase-auth";

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const member = useMember();
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const address = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(address)) return setError("Escreva um e-mail válido.");
    if (password.length < 6) return setError("A senha precisa ter pelo menos 6 caracteres.");
    setBusy(true);
    setError(null);
    try {
      if (creating) {
        await signUp(address, password);
        setSentTo(address);
        setCreating(false);
      } else {
        await signIn(address, password);
      }
      setPassword("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const waiting = member.status === "pending" || member.status === "error";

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

        {member.status === "loading" ? (
          <View className="h-[160px] rounded-card bg-muted" accessibilityLabel="Carregando" />
        ) : waiting ? (
          <View className="gap-item">
            <Text className="text-center text-[22px] font-bold">
              {member.status === "pending" ? "Falta o dono aprovar" : "Não foi possível abrir"}
            </Text>
            <Text className="text-center text-muted-foreground">
              {member.status === "pending" ? `Peça ao dono para aprovar ${member.email} na tela Conta.` : member.error}
            </Text>
            <Pressable accessibilityRole="button" onPress={member.refresh} className="min-h-[52px] items-center justify-center rounded-control bg-primary active:opacity-80">
              <Text className="font-bold text-primary-foreground">Verificar de novo</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={member.leave} className="min-h-[44px] items-center justify-center active:opacity-60">
              <Text className="font-semibold text-primary">Sair</Text>
            </Pressable>
            <DeleteAccount />
          </View>
        ) : (
          <View className="gap-item">
            {sentTo ? (
              <View className="rounded-control bg-moon p-inset">
                <Text className="text-[15px] text-moon-foreground">
                  Enviamos um link para {sentTo}. Abra o e-mail, toque no link e depois entre aqui.
                </Text>
              </View>
            ) : null}
            <Input value={email} onChangeText={setEmail} placeholder="E-mail" accessibilityLabel="E-mail" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textContentType="emailAddress" autoComplete="email" />
            <Input value={password} onChangeText={setPassword} placeholder="Senha" accessibilityLabel="Senha" secureTextEntry textContentType={creating ? "newPassword" : "password"} autoComplete={creating ? "new-password" : "current-password"} returnKeyType="go" onSubmitEditing={submit} />
            {error ? <Notice message={error} /> : null}
            <Pressable accessibilityRole="button" disabled={busy} onPress={submit} className="min-h-[52px] items-center justify-center rounded-control bg-primary active:opacity-80">
              <Text className="text-[17px] font-bold text-primary-foreground">
                {busy ? "Aguarde…" : creating ? "Criar conta" : "Entrar"}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setCreating(!creating);
                setError(null);
              }}
              className="min-h-[44px] items-center justify-center active:opacity-60"
            >
              <Text className="font-semibold text-primary">{creating ? "Já tenho conta" : "Criar uma conta nova"}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.push("/privacidade")} className="min-h-[44px] items-center justify-center active:opacity-60">
              <Text className="text-[13px] text-muted-foreground">Política de privacidade</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
