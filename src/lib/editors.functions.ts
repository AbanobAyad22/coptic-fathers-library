import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

export type EditorDTO = {
  email: string;
  registered: boolean;
  isSelf: boolean;
  isOwner: boolean;
  role: StaffRole;
  canRemove: boolean;
};

export type StaffRole = "admin" | "contributor" | "editor";
const STAFF_ROLES = ["admin", "contributor", "editor"] as const;
const roleSchema = z.enum(["contributor", "editor"]);
const emailSchema = z.object({ email: z.string().trim().toLowerCase().email().max(254) });
const addSchema = emailSchema.extend({ role: roleSchema });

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

// The owner is the oldest account that holds the admin role; only the owner can revoke access.
async function findOwnerId(db: Awaited<ReturnType<typeof adminDb>>) {
  const { data: roles } = await db.from("user_roles").select("user_id").eq("role", "admin");
  const ids = new Set((roles ?? []).map((r) => r.user_id));
  const { data } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const admins = (data?.users ?? []).filter((u) => ids.has(u.id));
  admins.sort((a, b) => a.created_at.localeCompare(b.created_at));
  return admins[0]?.id ?? null;
}

export const listEditorsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<EditorDTO[]> => {
    const db = await adminDb(context);
    const { data: emails, error } = await db
      .from("admin_emails")
      .select("email,role")
      .order("email");
    if (error) throw new Error(error.message);
    const { data: roles } = await db
      .from("user_roles")
      .select("user_id,role")
      .in("role", [...STAFF_ROLES]);
    const roleByUser = new Map((roles ?? []).map((r) => [r.user_id, r.role as StaffRole]));
    const adminIds = new Set(roleByUser.keys());
    const { data: users } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const all = users?.users ?? [];
    const byEmail = new Map(all.map((u) => [u.email?.toLowerCase() ?? "", u]));
    // Everyone with the admin role is listed, even if they were never added by email.
    const listed = new Set(emails.map((row) => row.email.toLowerCase()));
    const roleOnly = all
      .filter((u) => adminIds.has(u.id) && u.email && !listed.has(u.email.toLowerCase()))
      .map((u) => ({ email: u.email as string, role: roleByUser.get(u.id) ?? "admin" }));
    const ownerId = await findOwnerId(db);
    const viewerIsOwner = ownerId === context.userId;
    return [...emails, ...roleOnly].map((row) => {
      const user = byEmail.get(row.email.toLowerCase());
      const isSelf = user?.id === context.userId;
      const isOwner = !!user && user.id === ownerId;
      return {
        email: row.email,
        registered: !!user && adminIds.has(user.id),
        isSelf,
        isOwner,
        role: ((user && roleByUser.get(user.id)) ?? row.role) as StaffRole,
        canRemove: viewerIsOwner && !isSelf,
      };
    });
  });

// A person holds one staff role at a time; the owner's admin role is never replaced here.
async function setRole(db: Awaited<ReturnType<typeof adminDb>>, userId: string, role: StaffRole) {
  const { data: current } = await db
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (current) throw new Error("هذا الحساب مالك أو مدير بالفعل");
  await db.from("user_roles").delete().eq("user_id", userId).in("role", ["contributor", "editor"]);
  const { error } = await db.from("user_roles").insert({ user_id: userId, role });
  if (error) throw new Error(error.message);
}

export const addEditorFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => addSchema.parse(d))
  .handler(async ({ context, data }) => {
    const db = await adminDb(context);
    const { error } = await db.from("admin_emails").upsert({ email: data.email, role: data.role });
    if (error) throw new Error(error.message);
    // Someone who already confirmed their email gets access now; others get it when they confirm.
    const user = await findUserByEmail(db, data.email);
    if (user?.email_confirmed_at) await setRole(db, user.id, data.role);
    return { ok: true, active: !!user?.email_confirmed_at };
  });

export const removeEditorFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => emailSchema.parse(d))
  .handler(async ({ context, data }) => {
    const db = await adminDb(context);
    if ((await findOwnerId(db)) !== context.userId) {
      throw new Error("فقط مالك الموقع يستطيع سحب الصلاحيات");
    }
    const user = await findUserByEmail(db, data.email);
    if (user?.id === context.userId) throw new Error("لا يمكنك سحب صلاحيتك أنت");
    const { error } = await db.from("admin_emails").delete().eq("email", data.email);
    if (error) throw new Error(error.message);
    if (user)
      await db
        .from("user_roles")
        .delete()
        .eq("user_id", user.id)
        .in("role", [...STAFF_ROLES]);
    return { ok: true };
  });

export type EditorRequestDTO = { userId: string; email: string; note: string; createdAt: string };

export const listEditorRequestsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<EditorRequestDTO[]> => {
    const db = await adminDb(context);
    const { data, error } = await db
      .from("editor_requests")
      .select("user_id,email,note,created_at")
      .eq("status", "pending")
      .order("created_at");
    if (error) throw new Error(error.message);
    return data.map((r) => ({
      userId: r.user_id,
      email: r.email,
      note: r.note,
      createdAt: r.created_at,
    }));
  });

const requestIdSchema = z.object({ userId: z.string().uuid() });
const approveSchema = requestIdSchema.extend({ role: roleSchema });

export const approveEditorRequestFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => approveSchema.parse(d))
  .handler(async ({ context, data }) => {
    const db = await adminDb(context);
    const { data: user, error: userError } = await db.auth.admin.getUserById(data.userId);
    if (userError || !user.user?.email) throw new Error("المستخدم غير موجود");
    if (!user.user.email_confirmed_at) throw new Error("لم يؤكد المستخدم بريده بعد");
    const email = user.user.email.toLowerCase();
    const { error: e1 } = await db.from("admin_emails").upsert({ email, role: data.role });
    if (e1) throw new Error(e1.message);
    await setRole(db, data.userId, data.role);
    await db.from("editor_requests").delete().eq("user_id", data.userId);
    return { ok: true };
  });

export const rejectEditorRequestFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => requestIdSchema.parse(d))
  .handler(async ({ context, data }) => {
    const db = await adminDb(context);
    const { error } = await db
      .from("editor_requests")
      .update({ status: "rejected" })
      .eq("user_id", data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
