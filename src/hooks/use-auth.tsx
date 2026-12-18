import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { supabase } from "@/integrations/supabase/client";

export type StaffRole = "admin" | "editor" | "contributor";

type AuthValue = {
  user: User | null;
  ready: boolean;
  /** The owner: full access. */
  isAdmin: boolean;
  /** Any role that may open the dashboard. */
  staffRole: StaffRole | null;
};

const AuthContext = createContext<AuthValue>({
  user: null,
  ready: false,
  isAdmin: false,
  staffRole: null,
});

/** The app's single auth subscriber. Components read useAuth(). */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  const userId = user?.id;
  const { data: staffRole } = useQuery({
    queryKey: ["staff-role", userId],
    enabled: !!userId,
    queryFn: async (): Promise<StaffRole | null> => {
      if (!userId) return null;
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
      const roles = (data ?? []).map((r) => r.role as string);
      return (["admin", "editor", "contributor"] as const).find((r) => roles.includes(r)) ?? null;
    },
  });
  const role = user ? (staffRole ?? null) : null;

  return (
    <AuthContext.Provider value={{ user, ready, isAdmin: role === "admin", staffRole: role }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

/** Owner changes anything; an editor only what they created; a contributor nothing. */
export function useCanChange() {
  const { user, staffRole } = useAuth();
  return (createdBy: string | null | undefined) =>
    staffRole === "admin" || (staffRole === "editor" && !!user && createdBy === user.id);
}
