import { Text, View } from "react-native";

import { breakdown, formatBRL } from "@/lib/money";
import { moneyColors } from "@/lib/theme";

/** The change drawn as the notes and coins to hand back. */
export function ChangeMoney({ cents }: { cents: number }) {
  const parts = breakdown(cents);
  return (
    <View className="flex-row flex-wrap items-center justify-center gap-stack">
      {parts.map(({ value, count }) => {
        const note = value >= 200;
        const label = note ? String(value / 100) : value === 100 ? "R$1" : `${value}¢`;
        return (
          <View
            key={value}
            accessible
            accessibilityLabel={`${count} de ${formatBRL(value)}`}
            className="flex-row items-center gap-inline"
          >
            <Text className="text-[13px] font-semibold text-night-foreground">{count}×</Text>
            <View
              className={note ? "h-[30px] w-[52px] items-center justify-center rounded-[5px]" : "h-[34px] w-[34px] items-center justify-center rounded-[17px]"}
              style={{ backgroundColor: moneyColors[value] }}
            >
              <View className={note ? "absolute inset-[3px] rounded-[3px] border border-white/50" : "absolute inset-[3px] rounded-[14px] border border-white/50"} />
              <Text className={note ? "text-[14px] font-bold text-white" : "text-[11px] font-bold text-white"}>{label}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}
