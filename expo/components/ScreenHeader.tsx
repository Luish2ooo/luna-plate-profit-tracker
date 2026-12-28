import type { SFSymbol } from "expo-symbols";
import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type Action = { icon: SFSymbol; label: string; onPress: () => void; badge?: boolean };

export function ScreenHeader({ title, kicker, actions = [] }: { title: string; kicker?: string; actions?: Action[] }) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  return (
    <View className="flex-row items-end gap-stack px-margin pb-item" style={{ paddingTop: insets.top + 12 }}>
      <View className="flex-1">
        {kicker ? (
          <View className="flex-row items-center gap-inline">
            <SymbolView {...symbolProps("moon.fill", { android: "dark_mode" })} size={14} tintColor={colors.primary} />
            <Text className="flex-1 text-[13px] font-semibold text-primary">{kicker}</Text>
          </View>
        ) : null}
        <Text accessibilityRole="header" className="text-[34px] font-bold leading-[41px]">
          {title}
        </Text>
      </View>
      {actions.map((action) => (
        <Pressable
          key={action.label}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={action.onPress}
          className="h-[44px] w-[44px] items-center justify-center rounded-[22px] bg-secondary active:opacity-60"
        >
          <SymbolView {...symbolProps(action.icon)} size={22} tintColor={colors.foreground} />
          {action.badge ? (
            <View className="absolute right-[6px] top-[6px] h-[11px] w-[11px] rounded-[6px] bg-destructive" />
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}
