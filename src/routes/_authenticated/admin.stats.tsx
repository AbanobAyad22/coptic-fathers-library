import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { EmptyState } from "@/components/PageStates";
import { supabase } from "@/integrations/supabase/client";
import { getUserStatsFn } from "@/lib/user-stats.functions";

function ErrorLog() {
  const queryClient = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["admin", "errors"],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("error_logs")
        .select("id,message,url,created_at")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return rows;
    },
  });
  const clear = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("error_logs").delete().not("id", "is", null);
      if (error) throw error;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["admin", "errors"] }),
  });
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-bold">أخطاء المتصفح الأخيرة</h2>
        {data.length > 0 && (
          <button
            className="text-xs text-muted-foreground hover:underline"
            onClick={() => clear.mutate()}
          >
            مسح السجل
          </button>
        )}
      </div>
      {data.length === 0 ? (
        <p className="text-sm text-muted-foreground">لا أخطاء مسجلة.</p>
      ) : (
        <ul className="space-y-1 text-xs">
          {data.map((e) => (
            <li key={e.id} className="rounded-md border bg-card p-2" dir="ltr">
              <span className="font-bold">{e.message}</span>
              <span className="text-muted-foreground">
                {" "}
                — {e.url} — {new Date(e.created_at).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export const Route = createFileRoute("/_authenticated/admin/stats")({
  component: AdminStats,
});

const fmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short" });
const PROVIDERS: Record<string, string> = { email: "بريد", google: "Google", facebook: "Facebook" };

function AdminStats() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["admin", "user-stats"],
    queryFn: () => getUserStatsFn(),
    refetchOnWindowFocus: false,
  });

  if (isPending) return <p className="text-muted-foreground">جارٍ التحميل…</p>;
  if (isError) return <EmptyState>تعذّر تحميل الإحصائيات.</EmptyState>;

  const cards = [
    { label: "إجمالي المسجلين", value: data.total },
    { label: "سجّلوا الدخول", value: data.signedIn },
    { label: "دخلوا اليوم", value: data.activeToday },
    { label: "دخلوا آخر 7 أيام", value: data.activeLast7 },
    { label: "دخلوا آخر 30 يومًا", value: data.activeLast30 },
    { label: "مسجلون جدد (7 أيام)", value: data.newLast7 },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border bg-card p-4 shadow-soft">
            <p className="text-3xl font-bold text-gold">{c.value.toLocaleString("ar-EG")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{c.label}</p>
          </div>
        ))}
      </div>
      {data.truncated && (
        <p className="text-xs text-muted-foreground">الأرقام تشمل أول 5000 حساب فقط.</p>
      )}
      <section>
        <h2 className="mb-2 text-lg font-bold">آخر من دخل</h2>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-accent text-start">
              <tr>
                <th className="p-3 text-start">البريد</th>
                <th className="p-3 text-start">الطريقة</th>
                <th className="p-3 text-start">تاريخ التسجيل</th>
                <th className="p-3 text-start">آخر دخول</th>
              </tr>
            </thead>
            <tbody>
              {data.recent.map((u) => (
                <tr key={u.email} className="border-t">
                  <td className="p-3" dir="ltr">
                    {u.email}
                  </td>
                  <td className="p-3">{PROVIDERS[u.provider] ?? u.provider}</td>
                  <td className="p-3">{fmt.format(new Date(u.joined))}</td>
                  <td className="p-3">{u.lastSignIn ? fmt.format(new Date(u.lastSignIn)) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <ErrorLog />
    </div>
  );
}
