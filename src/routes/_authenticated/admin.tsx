import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

// Staff only (owner, editor, contributor). The database enforces the same rules on every change.
// The messages, roles and stats tabs are for the owner.
export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("has_any_role", {
      _roles: ["admin", "editor", "contributor"],
    });
    if (data !== true) throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [{ title: "لوحة التحكم — مكتبة الآباء" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminLayout,
});

const TABS = [
  { to: "/admin", label: "الآباء", hint: "إضافة الآباء وتعديل بياناتهم وصورهم", ownerOnly: false },
  {
    to: "/admin/contents",
    label: "المحتوى",
    hint: "إدارة الكتب والعظات والمقالات والأقوال",
    ownerOnly: false,
  },
  { to: "/admin/topics", label: "الموضوعات", hint: "إضافة الموضوعات وتعديلها", ownerOnly: false },
  {
    to: "/admin/messages",
    label: "الرسائل",
    hint: "رسائل التواصل الواردة من الزوار",
    ownerOnly: true,
  },
  { to: "/admin/editors", label: "الصلاحيات", hint: "منح الأدوار وسحبها", ownerOnly: true },
  {
    to: "/admin/stats",
    label: "الإحصائيات",
    hint: "عدد المسجلين وآخر من دخل وأخطاء الموقع",
    ownerOnly: true,
  },
] as const;

function AdminLayout() {
  const { isAdmin } = useAuth();
  const tabs = TABS.filter((tab) => isAdmin || !tab.ownerOnly);
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold">لوحة التحكم</h1>
      <nav className="mt-5 flex gap-2 overflow-x-auto border-b">
        {tabs.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            activeOptions={{ exact: true }}
            title={tab.hint}
            className="-mb-px shrink-0 rounded-t-lg border-b-2 border-transparent px-4 py-2.5 font-semibold text-muted-foreground transition-colors hover:border-gold/50 hover:bg-gold/10 hover:text-foreground"
            activeProps={{
              className: "!border-gold !bg-gold/15 !text-foreground",
            }}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <div className="mt-6">
        <Outlet />
      </div>
    </div>
  );
}
