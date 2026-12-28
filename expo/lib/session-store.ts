import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// The device token says the owner opened the app on this phone; the session token says who is using it now.
const DEVICE = "luna.device";
const SESSION = "luna.session";

// Quick view has no secure store; web storage is the accepted fallback there.
const store =
  Platform.OS === "web"
    ? {
        get: (key: string) => AsyncStorage.getItem(key),
        set: (key: string, value: string) => AsyncStorage.setItem(key, value),
        remove: (key: string) => AsyncStorage.removeItem(key),
      }
    : {
        get: (key: string) => SecureStore.getItemAsync(key),
        set: (key: string, value: string) => SecureStore.setItemAsync(key, value),
        remove: (key: string) => SecureStore.deleteItemAsync(key),
      };

type Tokens = { device: string | null; session: string | null };
let loaded: Promise<Tokens> | null = null;

export function readTokens(): Promise<Tokens> {
  loaded ??= Promise.all([store.get(DEVICE), store.get(SESSION)])
    .then(([device, session]) => ({ device, session }))
    .catch(() => ({ device: null, session: null }));
  return loaded;
}

async function save(key: string, field: keyof Tokens, value: string | null): Promise<void> {
  const tokens = await readTokens();
  loaded = Promise.resolve({ ...tokens, [field]: value });
  if (value) await store.set(key, value);
  else await store.remove(key);
}

export const saveDeviceToken = (value: string | null) => save(DEVICE, "device", value);
export const saveSessionToken = (value: string | null) => save(SESSION, "session", value);

export async function getAccessToken(): Promise<string | null> {
  return (await readTokens()).session;
}
