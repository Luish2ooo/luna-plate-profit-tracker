import type { ReactNode } from "react";
import { View } from "react-native";

import { useTabBarClearance } from "@/components/floating-tab-bar";

/** Holds a bar at the bottom of a tab screen, above the tab bar. */
export function Dock({ children }: { children: ReactNode }) {
  return <View style={{ paddingBottom: useTabBarClearance() + 16 }}>{children}</View>;
}
