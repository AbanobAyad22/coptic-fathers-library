import type { User } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type UserStatsDTO = {
  total: number;
  confirmed: number;
  signedIn: number;
  newLast7: number;
  activeToday: number;
  activeLast7: number;
  activeLast30: number;
  recent: { email: string; provider: string; joined: string; lastSignIn: string | null }[];
  truncated: boolean;
};

const DAY = 86_400_000;
const MAX_PAGES = 25;
const PER_PAGE = 200;

export const getUserStatsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<UserStatsDTO> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (isAdmin !== true) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const users: User[] = [];
    let truncated = false;
    for (let page = 1; page <= MAX_PAGES; page++) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: PER_PAGE });
      if (error) throw new Error(error.message);
      users.push(...data.users);
      if (data.users.length < PER_PAGE) break;
      if (page === MAX_PAGES) truncated = true;
    }

    const now = Date.now();
    const within = (iso: string | null | undefined, ms: number) =>
      !!iso && now - new Date(iso).getTime() <= ms;
    const recent = [...users]
      .sort((a, b) => (b.last_sign_in_at ?? "").localeCompare(a.last_sign_in_at ?? ""))
      .slice(0, 10)
      .map((u) => ({
        email: u.email ?? "—",
        provider: String(u.app_metadata["provider"] ?? "email"),
        joined: u.created_at,
        lastSignIn: u.last_sign_in_at ?? null,
      }));

    return {
      total: users.length,
      confirmed: users.filter((u) => u.email_confirmed_at).length,
      signedIn: users.filter((u) => u.last_sign_in_at).length,
      newLast7: users.filter((u) => within(u.created_at, 7 * DAY)).length,
      activeToday: users.filter((u) => within(u.last_sign_in_at, DAY)).length,
      activeLast7: users.filter((u) => within(u.last_sign_in_at, 7 * DAY)).length,
      activeLast30: users.filter((u) => within(u.last_sign_in_at, 30 * DAY)).length,
      recent,
      truncated,
    };
  });
