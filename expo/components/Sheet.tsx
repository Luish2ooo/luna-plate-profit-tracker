import { router } from "expo-router";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";

export function closeSheet() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

/** Frame of a sheet: title, close button, and room for the keyboard. */
export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background">
        <View
          className="flex-row items-center px-margin pb-stack"
          style={{ paddingTop: Platform.OS === "ios" ? 16 : insets.top + 12 }}
        >
          <Text accessibilityRole="header" className="flex-1 text-[22px] font-bold">
            {title}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={closeSheet}
            className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60"
          >
            <Text className="text-[17px] font-semibold text-primary">Fechar</Text>
          </Pressable>
        </View>
        <View style={[readable, { flex: 1 }]}>{children}</View>
      </View>
    </KeyboardAvoidingView>
  );
}
