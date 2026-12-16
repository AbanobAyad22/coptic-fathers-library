import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";

// Admin only. The database enforces the same rule on every change.
export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("has_role", { _user_id: context.user.id, _role: "admin" });
    if (data !== true) throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [{ title: "لوحة التحكم — مكتبة الآباء" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminLayout,
});

const TABS = [
  { to: "/admin", label: "الآباء", hint: "إضافة الآباء وتعديل بياناتهم وصورهم" },
  { to: "/admin/contents", label: "المحتوى", hint: "إدارة الكتب والعظات والمقالات والأقوال" },
  { to: "/admin/topics", label: "الموضوعات", hint: "إضافة الموضوعات وتعديلها" },
  { to: "/admin/messages", label: "الرسائل", hint: "رسائل التواصل الواردة من الزوار" },
  { to: "/admin/editors", label: "المحررون", hint: "منح صلاحية التعديل أو سحبها" },
  { to: "/admin/stats", label: "الإحصائيات", hint: "عدد المسجلين وآخر من دخل وأخطاء الموقع" },
] as const;

function AdminLayout() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold">لوحة التحكم</h1>
      <nav className="mt-5 flex gap-2 overflow-x-auto border-b">
        {TABS.map((tab) => (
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
