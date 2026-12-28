import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { AppState } from "react-native";

import { deleteAccount, joinRestaurant } from "./api.gen";
import { clearCart } from "./cart";
import { errorMessage } from "./errors";
import { signOut, useSession } from "./supabase-auth";
import { clearLoadCache } from "./use-load";

export type MemberStatus = "loading" | "signedOut" | "error" | "pending" | "staff" | "owner";

type Member = {
  status: MemberStatus;
  email: string;
  userId: string;
  error: string | null;
  refresh: () => Promise<void>;
  leave: () => Promise<void>;
  removeAccount: () => Promise<void>;
};

const MemberContext = createContext<Member | null>(null);

export function MemberProvider({ children }: { children: ReactNode }) {
  const { session, loading } = useSession();
  const userId = session?.user.id ?? "";
  const [answer, setAnswer] = useState<{ userId: string; role: "owner" | "staff" | "pending" } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const { role } = await joinRestaurant();
      setAnswer({ userId, role: role === "owner" || role === "staff" ? role : "pending" });
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [userId]);

  useEffect(() => {
    void refresh();
    // The owner may approve or remove someone while their app sits in the background.
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  const forget = () => {
    clearLoadCache();
    clearCart();
    setAnswer(null);
    setError(null);
  };

  const leave = async () => {
    await signOut();
    forget();
  };

  const removeAccount = async () => {
    await deleteAccount();
    await signOut();
    forget();
  };

  const role = answer && answer.userId === userId ? answer.role : null;
  const status: MemberStatus = loading ? "loading" : !session ? "signedOut" : (role ?? (error ? "error" : "loading"));

  return (
    <MemberContext.Provider
      value={{ status, email: session?.user.email ?? "", userId, error, refresh, leave, removeAccount }}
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
