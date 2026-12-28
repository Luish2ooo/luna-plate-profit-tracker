import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f6f7fb",
    foreground: "#141933",
    card: "#ffffff",
    cardForeground: "#141933",
    primary: "#23307f",
    primaryForeground: "#ffffff",
    secondary: "#eaecf5",
    secondaryForeground: "#141933",
    muted: "#eaecf5",
    mutedForeground: "#565d7c",
    destructive: "#b91c2b",
    destructiveForeground: "#ffffff",
    border: "#e2e4ef",
    input: "#eaecf5",
    night: "#1b2566",
    nightForeground: "#ffffff",
    moon: "#ffcf4a",
    moonForeground: "#1b2566",
  },
  dark: {
    background: "#0c0f24",
    foreground: "#eef0ff",
    card: "#171b37",
    cardForeground: "#eef0ff",
    primary: "#9aa6ff",
    primaryForeground: "#0c0f24",
    secondary: "#232849",
    secondaryForeground: "#eef0ff",
    muted: "#232849",
    mutedForeground: "#a6abc9",
    destructive: "#ff6b6b",
    destructiveForeground: "#0c0f24",
    border: "#2c3157",
    input: "#232849",
    night: "#232e7a",
    nightForeground: "#ffffff",
    moon: "#ffcf4a",
    moonForeground: "#1b2566",
  },
} as const;

// The colors of the Real notes and coins, so the change reads like the money in the drawer.
export const moneyColors: Record<number, string> = {
  20000: "#6f747c",
  10000: "#1f7a99",
  5000: "#a85f1c",
  2000: "#c99700",
  1000: "#b0343f",
  500: "#6a4a9c",
  200: "#2b64a8",
  100: "#b8941f",
  50: "#9aa0aa",
  25: "#b8941f",
  10: "#b8941f",
  5: "#a8653a",
  1: "#9aa0aa",
};

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
