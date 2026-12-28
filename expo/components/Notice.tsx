import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";

/** A failure, said plainly, with a way to try again. */
export function Notice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View accessibilityLiveRegion="polite" className="flex-row items-center gap-item rounded-control bg-destructive/10 px-inset py-stack">
      <Text className="flex-1 text-[15px] text-destructive">{message}</Text>
      {onRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry} className="min-h-[44px] justify-center active:opacity-60">
          <Text className="text-[15px] font-semibold text-destructive">Tentar de novo</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Placeholder({ rows = 3 }: { rows?: number }) {
  return (
    <View className="gap-stack px-margin" accessibilityLabel="Carregando">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} className="h-[64px] rounded-control bg-muted" />
      ))}
    </View>
  );
}
