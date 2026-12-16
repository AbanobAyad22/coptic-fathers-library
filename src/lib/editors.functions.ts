import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

export type EditorDTO = { email: string; registered: boolean; isSelf: boolean };

const emailSchema = z.object({ email: z.string().trim().toLowerCase().email().max(254) });

async function adminDb(context: { supabase: SupabaseClient<Database>; userId: string }) {
  const { data } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (data !== true) throw new Error("Forbidden");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function findUserByEmail(db: Awaited<ReturnType<typeof adminDb>>, email: string) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

export const listEditorsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<EditorDTO[]> => {
    const db = await adminDb(context);
    const { data: emails, error } = await db.from("admin_emails").select("email").order("email");
    if (error) throw new Error(error.message);
    const { data: roles } = await db.from("user_roles").select("user_id").eq("role", "admin");
    const adminIds = new Set((roles ?? []).map((r) => r.user_id));
    const { data: users } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const byEmail = new Map((users?.users ?? []).map((u) => [u.email?.toLowerCase() ?? "", u]));
    return emails.map((row) => {
      const user = byEmail.get(row.email.toLowerCase());
      return {
        email: row.email,
        registered: !!user && adminIds.has(user.id),
        isSelf: user?.id === context.userId,
      };
    });
  });

export const addEditorFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => emailSchema.parse(d))
  .handler(async ({ context, data }) => {
    const db = await adminDb(context);
    const { error } = await db.from("admin_emails").upsert({ email: data.email });
    if (error) throw new Error(error.message);
    // Someone who already confirmed their email gets access now; others get it when they confirm.
    const user = await findUserByEmail(db, data.email);
    if (user?.email_confirmed_at) {
      const { error: roleError } = await db
        .from("user_roles")
        .upsert({ user_id: user.id, role: "admin" }, { onConflict: "user_id,role" });
      if (roleError) throw new Error(roleError.message);
    }
    return { ok: true, active: !!user?.email_confirmed_at };
  });

export const removeEditorFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => emailSchema.parse(d))
  .handler(async ({ context, data }) => {
    const db = await adminDb(context);
    const user = await findUserByEmail(db, data.email);
    if (user?.id === context.userId) throw new Error("لا يمكنك سحب صلاحيتك أنت");
    const { error } = await db.from("admin_emails").delete().eq("email", data.email);
    if (error) throw new Error(error.message);
    if (user) await db.from("user_roles").delete().eq("user_id", user.id).eq("role", "admin");
    return { ok: true };
  });
