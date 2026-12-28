import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import {
  changeSecret,
  deleteAccount,
  type GetMeOutput,
  getMe,
  listSignInNames,
  ownerSignIn,
  signOut,
  staffSignIn,
} from "./api.gen";
import { clearCart } from "./cart";
import { apiErrorText, errorMessage } from "./errors";
import { ApiError } from "./lovable-api";
import { readTokens, saveDeviceToken, saveSessionToken } from "./session-store";
import { clearLoadCache } from "./use-load";

/**
 * locked: the owner has not opened the app on this phone yet.
 * signedOut: the phone is open, nobody is using it.
 * mustChange: a staff member who still has to choose their own code.
 */
export type MemberStatus = "loading" | "locked" | "signedOut" | "error" | "mustChange" | "staff" | "owner";

type Member = {
  status: MemberStatus;
  name: string;
  personId: string;
  error: string | null;
  /** The code typed to get in, so choosing a new one right after does not ask for it again. */
  typedCode: string | null;
  refresh: () => Promise<void>;
  unlock: (password: string) => Promise<void>;
  listNames: () => Promise<{ id: string; name: string }[]>;
  enter: (personId: string, pin: string) => Promise<void>;
  choose: (current: string, next: string) => Promise<void>;
  leave: () => Promise<void>;
  removeAccount: () => Promise<void>;
};

const MemberContext = createContext<Member | null>(null);
const DEVICE_LOCKED = "Este aparelho precisa da senha do dono.";

export function MemberProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [device, setDevice] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [person, setPerson] = useState<GetMeOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const typedCode = useRef<string | null>(null);

  const forget = useCallback(() => {
    clearLoadCache();
    clearCart();
    typedCode.current = null;
    setPerson(null);
    setSignedIn(false);
    setError(null);
  }, []);

  const refresh = useCallback(async () => {
    const tokens = await readTokens();
    setDevice(tokens.device);
    if (tokens.session) {
      setSignedIn(true);
      try {
        setPerson(await getMe());
        setError(null);
      } catch (e) {
        // The session ended: it expired, the code was reset or the owner locked this phone.
        if (e instanceof ApiError && e.status === 401) {
          await saveSessionToken(null);
          forget();
        } else {
          setError(errorMessage(e));
        }
      }
    }
    setReady(true);
  }, [forget]);

  useEffect(() => {
    void refresh();
    // The owner may reset a code or lock this phone while the app sits in the background.
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  const started = async (sessionToken: string, next: GetMeOutput) => {
    await saveSessionToken(sessionToken);
    clearLoadCache();
    setSignedIn(true);
    setPerson(next);
    setError(null);
  };

  // The owner locked this phone from another one: ask for the password again.
  const onDevice = async <T,>(call: (deviceToken: string) => Promise<T>): Promise<T> => {
    try {
      return await call(device ?? "");
    } catch (e) {
      if (e instanceof ApiError && e.status === 403 && apiErrorText(e) === DEVICE_LOCKED) {
        await saveDeviceToken(null);
        setDevice(null);
      }
      throw e;
    }
  };

  const unlock = async (password: string) => {
    const answer = await ownerSignIn(device ? { password, deviceToken: device } : { password });
    await saveDeviceToken(answer.deviceToken);
    setDevice(answer.deviceToken);
    await started(answer.sessionToken, answer.person);
  };

  const listNames = async () => (await onDevice((deviceToken) => listSignInNames({ deviceToken }))).staff;

  const enter = async (personId: string, pin: string) => {
    const answer = await onDevice((deviceToken) => staffSignIn({ deviceToken, personId, pin }));
    typedCode.current = pin;
    await started(answer.sessionToken, answer.person);
  };

  const choose = async (current: string, next: string) => {
    await changeSecret({ current, next });
    typedCode.current = null;
    setPerson((now) => (now ? { ...now, mustChange: false } : now));
  };

  const leave = async () => {
    // Leaving works without internet too; the session then ends on its own.
    await signOut().catch(() => undefined);
    await saveSessionToken(null);
    forget();
  };

  const removeAccount = async () => {
    await deleteAccount();
    await saveSessionToken(null);
    await saveDeviceToken(null);
    setDevice(null);
    forget();
  };

  let status: MemberStatus;
  if (!ready) status = "loading";
  else if (person) status = person.mustChange ? "mustChange" : person.role === "owner" ? "owner" : "staff";
  else if (signedIn) status = error ? "error" : "loading";
  else status = device ? "signedOut" : "locked";

  return (
    <MemberContext.Provider
      value={{
        status,
        name: person?.name ?? "",
        personId: person?.id ?? "",
        error,
        typedCode: typedCode.current,
        refresh,
        unlock,
        listNames,
        enter,
        choose,
        leave,
        removeAccount,
      }}
    >
      {children}
    </MemberContext.Provider>
  );
}

export function useMember(): Member {
  const member = useContext(MemberContext);
  if (!member) throw new Error("useMember needs MemberProvider");
  return member;
}
