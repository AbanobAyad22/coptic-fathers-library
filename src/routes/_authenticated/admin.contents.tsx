import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { BulkImport } from "@/components/BulkImport";
import { useCanChange } from "@/hooks/use-auth";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { EmptyState } from "@/components/PageStates";
import { RichTextEditor } from "@/components/RichTextEditor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import {
  CONTENT_TYPES,
  CONTENT_TYPE_SINGULAR,
  isContentType,
  type ContentType,
} from "@/lib/content-types";

export const Route = createFileRoute("/_authenticated/admin/contents")({
  component: AdminContents,
});

const NONE = "none";

type ContentForm = {
  id: string | null;
  title: string;
  body: string;
  type: ContentType;
  fatherId: string;
  topicId: string;
  source: string;
  sourceUrl: string;
  published: boolean;
};

function AdminContents() {
  const queryClient = useQueryClient();
  const canChange = useCanChange();
  const [form, setForm] = useState<ContentForm | null>(null);
  const [fatherFilter, setFatherFilter] = useState("");
  const [text, setText] = useState("");

  const { data: fathers = [] } = useQuery({
    queryKey: ["admin", "father-options"],
    queryFn: async () => {
      const { data, error } = await supabase.from("fathers").select("id,name").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  const { data: topics = [] } = useQuery({
    queryKey: ["admin", "topics"],
    queryFn: async () => {
      const { data, error } = await supabase.from("topics").select("id,name,slug").order("name");
      if (error) throw error;
      return data;
    },
  });
  const { data: contents = [], isPending } = useQuery({
    queryKey: ["admin", "contents"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contents")
        .select("id,title,body,type,father_id,topic_id,source,source_url,published,created_by")
        .order("created_at", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });

  const fatherName = (id: string) => fathers.find((f) => f.id === id)?.name ?? "";
  const shown = contents.filter(
    (c) =>
      (!fatherFilter || c.father_id === fatherFilter) && (!text || c.title.includes(text.trim())),
  );

  const save = useMutation({
    mutationFn: async (f: ContentForm) => {
      const row = {
        title: f.title.trim(),
        body: f.body,
        type: f.type,
        father_id: f.fatherId,
        topic_id: f.topicId || null,
        source: f.source.trim(),
        source_url: f.sourceUrl.trim() || null,
        published: f.published,
      };
      const { error } = f.id
        ? await supabase.from("contents").update(row).eq("id", f.id)
        : await supabase.from("contents").insert(row);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries();
      setForm(null);
      toast.success("تم الحفظ");
    },
    onError: () => toast.error("تعذر الحفظ."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contents").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries();
      toast.success("تم الحذف");
    },
    onError: () => toast.error("تعذر الحذف."),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (!form.fatherId) return void toast.error("اختر الأب.");
    if (!form.source.trim()) return void toast.error("اكتب المصدر: كل محتوى يظهر معه مصدره.");
    if (form.sourceUrl.trim() && !/^https?:\/\//i.test(form.sourceUrl.trim())) {
      return void toast.error("رابط المصدر يجب أن يبدأ بـ https://");
    }
    save.mutate(form);
  }

  const set = (patch: Partial<ContentForm>) =>
    setForm((current) => (current ? { ...current, ...patch } : current));

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">المحتوى ({shown.length})</h2>
        <div className="flex gap-2">
          <BulkImport />
          <Button
            onClick={() =>
              setForm({
                id: null,
                title: "",
                body: "",
                type: "book",
                fatherId: fatherFilter || (fathers[0]?.id ?? ""),
                topicId: "",
                source: "",
                sourceUrl: "",
                published: true,
              })
            }
          >
            <Plus className="size-4" />
            إضافة محتوى
          </Button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="بحث في العناوين…"
          aria-label="بحث في العناوين"
          className="bg-card"
        />
        <Select
          dir="rtl"
          value={fatherFilter || NONE}
          onValueChange={(v) => setFatherFilter(v === NONE ? "" : v)}
        >
          <SelectTrigger aria-label="تصفية حسب الأب" className="bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>كل الآباء</SelectItem>
            {fathers.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        {isPending ? (
          <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
        ) : shown.length === 0 ? (
          <EmptyState>لا يوجد محتوى مطابق.</EmptyState>
        ) : (
          shown.map((c) => (
            <div
              key={c.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-3"
            >
              <div className="min-w-0">
                <p className="truncate font-bold">{c.title}</p>
                <p className="mt-1 flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="secondary" className="shrink-0">
                    {CONTENT_TYPE_SINGULAR[c.type]}
                  </Badge>
                  {!c.published && <Badge variant="outline">مسودة</Badge>}
                  <span className="truncate">{fatherName(c.father_id)}</span>
                </p>
              </div>
              {canChange(c.created_by) && (
                <div className="flex shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`تعديل ${c.title}`}
                    onClick={() =>
                      setForm({
                        id: c.id,
                        title: c.title,
                        body: c.body,
                        type: c.type,
                        fatherId: c.father_id,
                        topicId: c.topic_id ?? "",
                        source: c.source,
                        sourceUrl: c.source_url ?? "",
                        published: c.published,
                      })
                    }
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <ConfirmDelete name={c.title} onConfirm={() => remove.mutate(c.id)} />
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <Dialog open={form !== null} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{form?.id ? "تعديل محتوى" : "إضافة محتوى"}</DialogTitle>
          </DialogHeader>
          {form && (
            <form onSubmit={submit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="c-title">العنوان</Label>
                <Input
                  id="c-title"
                  value={form.title}
                  onChange={(e) => set({ title: e.target.value })}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label>الأب</Label>
                <Select dir="rtl" value={form.fatherId} onValueChange={(v) => set({ fatherId: v })}>
                  <SelectTrigger aria-label="الأب">
                    <SelectValue placeholder="اختر الأب" />
                  </SelectTrigger>
                  <SelectContent>
                    {fathers.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="c-source">المصدر (اسم الكتاب أو العظة…)</Label>
                <Input
                  id="c-source"
                  value={form.source}
                  onChange={(e) => set({ source: e.target.value })}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="c-url">رابط الكتاب (Google Drive)</Label>
                <Input
                  id="c-url"
                  dir="ltr"
                  value={form.sourceUrl}
                  onChange={(e) => set({ sourceUrl: e.target.value })}
                />
              </div>
              <details className="rounded-lg border p-3">
                <summary className="cursor-pointer text-sm font-semibold">
                  خيارات إضافية (اختياري)
                </summary>
                <div className="mt-3 flex flex-col gap-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <Label>النوع</Label>
                      <Select
                        dir="rtl"
                        value={form.type}
                        onValueChange={(v) => isContentType(v) && set({ type: v })}
                      >
                        <SelectTrigger aria-label="النوع">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CONTENT_TYPES.map((t) => (
                            <SelectItem key={t} value={t}>
                              {CONTENT_TYPE_SINGULAR[t]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label>الموضوع</Label>
                      <Select
                        dir="rtl"
                        value={form.topicId || NONE}
                        onValueChange={(v) => set({ topicId: v === NONE ? "" : v })}
                      >
                        <SelectTrigger aria-label="الموضوع">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE}>بدون موضوع</SelectItem>
                          {topics.map((t) => (
                            <SelectItem key={t.id} value={t.id}>
                              {t.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label>النص</Label>
                    <RichTextEditor
                      key={form.id ?? "new"}
                      label="النص"
                      value={form.body}
                      onChange={(body) => set({ body })}
                    />
                  </div>
                </div>
              </details>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => set({ published: e.target.checked })}
                />
                نشر المحتوى (أزل العلامة ليبقى مسودة لا يراها الزوار)
              </label>
              <Button type="submit" disabled={save.isPending}>
                حفظ
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
