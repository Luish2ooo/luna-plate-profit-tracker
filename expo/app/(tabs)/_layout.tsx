import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { useMember } from "@/lib/member";
import { tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

export default function TabsLayout() {
  const options = usePlatformTabsOptions();
  const colors = useThemeColors();
  const owner = useMember().status === "owner";
  return (
    <NativeTabs {...options} tintColor={colors.primary} indicatorColor={colors.secondary} labelVisibilityMode="labeled">
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name} hidden={tab.ownerOnly && !owner}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
