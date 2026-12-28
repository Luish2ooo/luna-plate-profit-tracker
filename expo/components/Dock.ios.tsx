import type { ReactNode } from "react";
import { SafeAreaView } from "react-native-screens/experimental";

/** The iPhone's tab bar floats over the screen; this safe area knows how tall it is. */
export function Dock({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView edges={{ bottom: true }} style={{ flex: 0 }}>
      {children}
    </SafeAreaView>
  );
}
