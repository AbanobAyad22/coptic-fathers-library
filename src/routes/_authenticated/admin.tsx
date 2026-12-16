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
  { to: "/admin", label: "الآباء" },
  { to: "/admin/contents", label: "المحتوى" },
  { to: "/admin/topics", label: "الموضوعات" },
  { to: "/admin/messages", label: "الرسائل" },
  { to: "/admin/editors", label: "المحررون" },
  { to: "/admin/stats", label: "الإحصائيات" },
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
            className="-mb-px shrink-0 border-b-2 border-transparent px-4 py-2.5 font-semibold text-muted-foreground hover:text-foreground"
            activeProps={{ className: "border-gold text-foreground" }}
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
