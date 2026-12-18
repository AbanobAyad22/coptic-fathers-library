import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ConfirmDelete } from "@/components/ConfirmDelete";
import { EmptyState } from "@/components/PageStates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  addEditorFn,
  approveEditorRequestFn,
  listEditorRequestsFn,
  listEditorsFn,
  rejectEditorRequestFn,
  removeEditorFn,
} from "@/lib/editors.functions";

export const Route = createFileRoute("/_authenticated/admin/editors")({
  component: AdminEditors,
});

const KEY = ["admin", "editors"];
const REQUESTS_KEY = ["admin", "editor-requests"];

type Role = "contributor" | "editor";
const ROLE_LABELS = {
  admin: "المالك",
  editor: "محرر (يضيف ويحذف ما أضافه)",
  contributor: "رافع محتوى (يضيف فقط)",
} as const;

function RoleSelect({
  value,
  onChange,
  label,
}: {
  value: Role;
  onChange: (role: Role) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as Role)}
      className="h-11 rounded-md border bg-card px-2 text-sm"
    >
      <option value="contributor">{ROLE_LABELS.contributor}</option>
      <option value="editor">{ROLE_LABELS.editor}</option>
    </select>
  );
}

function AdminEditors() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("contributor");
  const [requestRoles, setRequestRoles] = useState<Record<string, Role>>({});

  const {
    data: editors = [],
    isPending,
    isError,
  } = useQuery({
    queryKey: KEY,
    queryFn: () => listEditorsFn(),
  });

  const { data: requests = [] } = useQuery({
    queryKey: REQUESTS_KEY,
    queryFn: () => listEditorRequestsFn(),
  });

  const approve = useMutation({
    mutationFn: (userId: string) =>
      approveEditorRequestFn({ data: { userId, role: requestRoles[userId] ?? "contributor" } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: KEY });
      void queryClient.invalidateQueries({ queryKey: REQUESTS_KEY });
      toast.success("تم منح الصلاحية");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "تعذرت الموافقة"),
  });

  const reject = useMutation({
    mutationFn: (userId: string) => rejectEditorRequestFn({ data: { userId } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: REQUESTS_KEY });
      toast.success("تم رفض الطلب");
    },
    onError: () => toast.error("تعذر رفض الطلب"),
  });

  const add = useMutation({
    mutationFn: (value: string) => addEditorFn({ data: { email: value, role } }),
    onSuccess: (result) => {
      setEmail("");
      void queryClient.invalidateQueries({ queryKey: KEY });
      toast.success(
        result.active ? "تم منحه الصلاحية الآن" : "ستُمنح الصلاحية عند إنشاء الحساب وتأكيد البريد",
      );
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "تعذّرت الإضافة"),
  });

  const remove = useMutation({
    mutationFn: (value: string) => removeEditorFn({ data: { email: value } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: KEY });
      toast.success("تم سحب الصلاحية");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "تعذّر سحب الصلاحية"),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (email.trim()) add.mutate(email.trim());
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        الأدوار: «رافع محتوى» يضيف فقط ولا يحذف ولا يعدّل، و«محرر» يضيف ويعدّل ويحذف ما أضافه هو فقط.
        المالك وحده يرى المحتوى كله ويدير الصلاحيات والإحصائيات. يمكن لأي شخص طلب صلاحية من ملفه
        الشخصي فتظهر طلباته هنا، أو أضف بريدًا مباشرة فتُمنح الصلاحية عند تأكيد بريده.
      </p>

      {requests.length > 0 && (
        <section
          aria-labelledby="pending-requests"
          className="rounded-xl border border-gold/60 bg-card"
        >
          <h2 id="pending-requests" className="border-b px-4 py-3 font-bold">
            طلبات بانتظار الموافقة ({requests.length})
          </h2>
          <ul className="divide-y">
            {requests.map((r) => (
              <li key={r.userId} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p dir="ltr" className="truncate text-left text-sm">
                    {r.email}
                  </p>
                  {r.note && <p className="mt-1 text-sm text-muted-foreground">{r.note}</p>}
                </div>
                <RoleSelect
                  label="الدور"
                  value={requestRoles[r.userId] ?? "contributor"}
                  onChange={(next) => setRequestRoles((prev) => ({ ...prev, [r.userId]: next }))}
                />
                <Button
                  size="sm"
                  onClick={() => approve.mutate(r.userId)}
                  disabled={approve.isPending}
                >
                  موافقة
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => reject.mutate(r.userId)}
                  disabled={reject.isPending}
                >
                  رفض
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <form onSubmit={submit} className="flex flex-wrap gap-2">
        <Input
          type="email"
          dir="ltr"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.com"
          aria-label="البريد الإلكتروني"
          className="h-11 bg-card text-left"
        />
        <RoleSelect label="دور الشخص" value={role} onChange={setRole} />
        <Button type="submit" className="h-11 shrink-0" disabled={add.isPending}>
          إضافة
        </Button>
      </form>

      {isPending ? (
        <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
      ) : isError ? (
        <EmptyState>تعذّر تحميل القائمة.</EmptyState>
      ) : editors.length === 0 ? (
        <EmptyState>لا يوجد أحد بعد.</EmptyState>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {editors.map((editor) => (
            <li key={editor.email} className="flex items-center gap-3 px-4 py-3">
              <span dir="ltr" className="min-w-0 flex-1 truncate text-left text-sm">
                {editor.email}
              </span>
              {editor.isOwner ? (
                <Badge>المالك</Badge>
              ) : (
                <Badge variant="secondary">{ROLE_LABELS[editor.role]}</Badge>
              )}
              <Badge variant={editor.registered ? "secondary" : "outline"}>
                {editor.registered ? "مفعّل" : "بانتظار التسجيل"}
              </Badge>
              {editor.canRemove && (
                <ConfirmDelete name={editor.email} onConfirm={() => remove.mutate(editor.email)} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
